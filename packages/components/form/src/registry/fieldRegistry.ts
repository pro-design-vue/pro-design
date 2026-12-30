/*
 * 字段组件注册表：内置字段与自定义字段分离，支持覆盖恢复、作用域隔离与响应式分派。
 */
import { shallowRef } from 'vue'
import type { Component, ShallowRef } from 'vue'
import { isString } from '@pro-design-vue/utils'
import { normalizeFieldType } from '../utils/fieldType'

import FieldText from '../fields/FieldText'
import FieldDigit from '../fields/FieldDigit'
import FieldDigitRange from '../fields/FieldDigitRange'
import FieldTextarea from '../fields/FieldTextarea'
import FieldPassword from '../fields/FieldPassword'
import FieldSelect from '../fields/FieldSelect'
import FieldTreeSelect from '../fields/FieldTreeSelect'
import FieldCheckbox from '../fields/FieldCheckbox'
import FieldCheckboxGroup from '../fields/FieldCheckboxGroup'
import FieldRadioGroup from '../fields/FieldRadioGroup'
import FieldCascader from '../fields/FieldCascader'
import FieldSwitch from '../fields/FieldSwitch'
import FieldSlider from '../fields/FieldSlider'
import FieldRate from '../fields/FieldRate'
import FieldDatePicker from '../fields/FieldDatePicker'
import FieldDateRangePicker from '../fields/FieldDateRangePicker'
import FieldTimePicker from '../fields/FieldTimePicker'
import FieldTimeRangePicker from '../fields/FieldTimeRangePicker'
import FieldUploadButton from '../fields/FieldUploadButton'
import FieldUploadDragger from '../fields/FieldUploadDragger'
import FieldUploadPicture from '../fields/FieldUploadPicture'
import FieldUploadPictureList from '../fields/FieldUploadPictureList'
import FieldColor from '../fields/FieldColor'
import FieldEditableTable from '../fields/FieldEditableTable'

/** 内置字段基线，冻结后仅作为兜底与恢复源，不会被注册/注销修改 */
export const builtinFieldMap: Readonly<Record<string, Component>> = Object.freeze({
  text: FieldText,
  digit: FieldDigit,
  digitRange: FieldDigitRange,
  select: FieldSelect,
  cascader: FieldCascader,
  textarea: FieldTextarea,
  password: FieldPassword,
  treeSelect: FieldTreeSelect,
  checkbox: FieldCheckbox,
  checkboxGroup: FieldCheckboxGroup,
  radioGroup: FieldRadioGroup,
  switch: FieldSwitch,
  slider: FieldSlider,
  rate: FieldRate,
  date: FieldDatePicker,
  dateRange: FieldDateRangePicker,
  time: FieldTimePicker,
  timeRange: FieldTimeRangePicker,
  uploadButton: FieldUploadButton,
  uploadDragger: FieldUploadDragger,
  uploadPicture: FieldUploadPicture,
  uploadPictureList: FieldUploadPictureList,
  color: FieldColor,
  editableTable: FieldEditableTable,
})

export interface FieldRegistry {
  /** 响应式自定义字段表（规范键 → 组件） */
  customFieldMap: ShallowRef<Record<string, Component>>
  /** 注册自定义字段，返回仅注销本次注册的句柄 */
  registerField: (customFieldType: string, fieldComponent: Component) => () => void
  /** 注销自定义字段并恢复内置实现（内置字段永不被删除） */
  unregisterField: (customFieldType: string) => void
  /** 按规范键解析当前生效的字段组件，兜底为内置 text */
  resolveFieldComponent: (fieldType: string) => Component | undefined
  /** 查询当前生效的字段组件（custom → builtin，不含兜底） */
  getFieldComponent: (fieldType: string) => Component | undefined
}

const isValidComponent = (value: unknown): value is Component =>
  (typeof value === 'object' && value !== null) || typeof value === 'function'

const warn = (message: string) => {
  if (process.env.NODE_ENV !== 'production') {
    console.warn(`[ProForm] ${message}`)
  }
}

/** 创建一个独立的字段注册表，可供微前端/单应用作用域隔离使用 */
export function createFieldRegistry(): FieldRegistry {
  const customFieldMap = shallowRef<Record<string, Component>>({})

  const getFieldComponent = (fieldType: string): Component | undefined => {
    if (!isString(fieldType)) return undefined
    const key = normalizeFieldType(fieldType)
    void customFieldMap.value
    return customFieldMap.value[key] ?? builtinFieldMap[key]
  }

  const resolveFieldComponent = (fieldType: string): Component | undefined =>
    getFieldComponent(fieldType) ?? builtinFieldMap.text

  const registerField = (customFieldType: string, fieldComponent: Component): (() => void) => {
    if (!isString(customFieldType) || !customFieldType.trim()) {
      warn('registerField 需要非空的字段类型名')
      return () => {}
    }
    if (!isValidComponent(fieldComponent)) {
      warn(`registerField("${customFieldType}") 需要合法的 Vue 组件`)
      return () => {}
    }
    const key = normalizeFieldType(customFieldType.trim())
    if (builtinFieldMap[key]) {
      warn(`registerField("${customFieldType}") 覆盖了内置字段类型 "${key}"`)
    }
    customFieldMap.value = { ...customFieldMap.value, [key]: fieldComponent }

    let active = true
    return () => {
      if (!active) return
      active = false
      // 仅当当前仍指向本次注册的组件时才删除，避免误注销后续注册；
      // 删除自定义键后，内置字段自动通过 builtinFieldMap 恢复
      if (customFieldMap.value[key] !== fieldComponent) return
      const next = { ...customFieldMap.value }
      delete next[key]
      customFieldMap.value = next
    }
  }

  const unregisterField = (customFieldType: string): void => {
    if (!isString(customFieldType) || !customFieldType.trim()) return
    const key = normalizeFieldType(customFieldType.trim())
    if (!(key in customFieldMap.value)) return
    const next = { ...customFieldMap.value }
    delete next[key]
    customFieldMap.value = next
  }

  return {
    customFieldMap,
    registerField,
    unregisterField,
    resolveFieldComponent,
    getFieldComponent,
  }
}

/** 默认全局注册表；公开 API 均代理到它 */
export const defaultFieldRegistry = createFieldRegistry()
export const { registerField, unregisterField, resolveFieldComponent, getFieldComponent } =
  defaultFieldRegistry

/**
 * 兼容旧版 `fieldComponentMap` 的只读/同步视图。
 * 读取时解析「自定义 → 内置」，写入/删除同步到全局自定义注册表，内置字段永不被删除。
 */
export const fieldComponentMap: Record<string, Component> = new Proxy(
  {} as Record<string, Component>,
  {
    get(_target, prop) {
      if (typeof prop !== 'string') return undefined
      return defaultFieldRegistry.getFieldComponent(prop)
    },
    has(_target, prop) {
      if (typeof prop !== 'string') return false
      return defaultFieldRegistry.getFieldComponent(prop) !== undefined
    },
    ownKeys() {
      return Array.from(
        new Set([
          ...Object.keys(builtinFieldMap),
          ...Object.keys(defaultFieldRegistry.customFieldMap.value),
        ]),
      )
    },
    getOwnPropertyDescriptor(_target, prop) {
      if (typeof prop !== 'string' || defaultFieldRegistry.getFieldComponent(prop) === undefined) {
        return undefined
      }
      return {
        enumerable: true,
        configurable: true,
        value: defaultFieldRegistry.getFieldComponent(prop),
      }
    },
    set(_target, prop, value) {
      if (typeof prop === 'string') {
        defaultFieldRegistry.registerField(prop, value as Component)
      }
      return true
    },
    deleteProperty(_target, prop) {
      if (typeof prop === 'string') {
        defaultFieldRegistry.unregisterField(prop)
      }
      return true
    },
  },
)
