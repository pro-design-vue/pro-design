/*
 * @Author: shen
 * @Date: 2023-08-09 16:56:49
 * @LastEditors: shen
 * @LastEditTime: 2026-07-30 09:41:34
 * @Description:
 */
import type { PropType } from 'vue'
import type { ProFormItemType } from '../type'

import { defineComponent, computed, watch, ref } from 'vue'
import { Form } from 'ant-design-vue'
import { useIntl } from '@pro-design-vue/components/config-provider'
import { useInjectSlots } from '../context/FormSlotsContext'
import { useInjectForm } from '../context/FormContext'
import { useInjectFormList } from '../context/FormListContext'
import { useProvideFormFieldKey } from '../context/FormFieldContext'
import { useFieldValue } from '../hooks/useFieldValue'
import {
  builtinFieldMap,
  defaultFieldRegistry,
  resolveFieldComponent,
} from '../registry/fieldRegistry'
import { ProFieldType } from '../fieldType'
import { createEditableTableRules } from '../utils/editableTable'
import { normalizeFieldType } from '../utils/fieldType'
import { getLinkageTargetKeys, shouldApplyLinkageDisabled } from '../utils/formLinkage'
import {
  get,
  isEqual,
  isNumber,
  merge,
  omitUndefined,
  pickKeys,
  RenderVNode,
  runFunction,
  set,
} from '@pro-design-vue/utils'
import getSlot from '../utils/getSlot'
import FormColWrapper from './FormColWrapper'
import FormTitle from './FormTitle'
import covertFormName from '../utils/namePath'
import fieldPropsMap from '../utils/fieldPropsMap'
import fieldWidthSizeMap from '../utils/fieldWidthSizeMap'

const ALL_ANTD_PROP_KEYS = [
  'autoLink',
  'colon',
  'hasFeedback',
  'labelAlign',
  'labelCol',
  'htmlFor',
  'required',
  'validateFirst',
  'validateStatus',
  'validateTrigger',
  'wrapperCol',
  'rules',
  'style',
  'class',
]

const IGNORE_WIDTH_VALUE_TYPE = ['switch', 'radioButton', 'radio', 'rate']
const SLOT_NAMES = ['extra', 'help']

/** 合并用户配置的规则与组件内置规则，没有内置规则时保持原引用 */
const mergeRules = (rules?: any, builtInRules?: any[]) => {
  if (!builtInRules?.length) return rules
  return [...(Array.isArray(rules) ? rules : rules ? [rules] : []), ...builtInRules]
}

export default defineComponent({
  name: 'FormItem',
  inheritAttrs: false,
  props: {
    item: {
      type: Object as PropType<ProFormItemType>,
      default: () => ({}),
    },
    grid: {
      type: Boolean,
      default: undefined,
    },
  },
  setup(props) {
    const {
      grid,
      action,
      formKey,
      prefixCls,
      formData,
      formDataVersion,
      readonly,
      readonlyProps,
      disabledKeys,
      hiddenKeys,
      allDisabledKeys,
      labelCol,
      wrapperCol,
      onPressEnter,
      updateHiddenKeys,
      updateDisabledKeys,
      updateRequestKeys,
    } = useInjectForm()
    const { isList, listKey, listName, rowData } = useInjectFormList()
    const formSlotsContext = useInjectSlots()
    const intl = useIntl()
    const fieldLinkageKey = computed(() => String(props.item.key ?? ''))
    useProvideFormFieldKey(fieldLinkageKey)
    const { fieldValue, onValueChange } = useFieldValue<any>({
      isList,
      namePath: computed(() => props.item.name!),
      initialValue: props.item.initialValue,
      convertValue: props.item.convertValue,
      transform: props.item.transform,
    })
    const fieldRef = ref()
    const formItemRef = ref()
    const mergeGrid = computed(() => props.grid ?? grid?.value)
    const fieldType = computed(() => {
      // 读取自定义字段表以建立响应式依赖，动态注册/注销时重新分派
      void defaultFieldRegistry.customFieldMap.value
      return normalizeFieldType(props.item.fieldType ?? 'text')
    })
    const mergeReadonly = computed(() => {
      const readonlyProp = props.item.readonly ?? readonly?.value
      if (typeof readonlyProp === 'function') {
        return runFunction(readonlyProp, formData.value, rowData?.value)
      }
      return readonlyProp
    })
    const mergeReadonlyProps = computed(() =>
      merge({}, readonlyProps?.value, props.item.readonlyProps),
    )
    // 可编辑表格：提交时对表格内的所有单元格做全量校验
    const editableTableRules = computed(() => {
      if (mergeReadonly.value || fieldType.value !== ProFieldType.EDITABLE_TABLE) {
        return undefined
      }
      return createEditableTableRules({
        validateAll: () => fieldRef.value?.validateAll?.() ?? Promise.resolve(undefined),
        getErrorMessage: (errorCount) =>
          intl
            .getMessage('editableTable.invalid', '表格中有 {count} 项未通过校验')
            .replace('{count}', String(errorCount)),
      })
    })
    const linkageDisabledKeys = computed(() =>
      getLinkageTargetKeys(disabledKeys.value, fieldLinkageKey.value),
    )
    const linkageHiddenKeys = computed(() =>
      getLinkageTargetKeys(hiddenKeys.value, fieldLinkageKey.value),
    )
    const isIgnoreWidth = computed(
      () => props.item.ignoreWidth ?? IGNORE_WIDTH_VALUE_TYPE.includes(fieldType.value),
    )
    const formItemProps = computed(() => {
      const raw = props.item.formItemProps
      if (typeof raw === 'function') {
        return runFunction(raw, formData.value, rowData?.value) ?? {}
      }
      return raw ?? {}
    })
    const restItemProps = computed(() => {
      const rulesProp = props.item.rules ?? formItemProps.value.rules
      const rules = mergeReadonly.value
        ? undefined
        : runFunction(rulesProp, formData.value, action, rowData?.value)
      return omitUndefined({
        ...pickKeys(formItemProps.value, ALL_ANTD_PROP_KEYS),
        labelCol: formItemProps.value?.labelCol ?? labelCol?.value,
        wrapperCol: formItemProps.value?.wrapperCol ?? wrapperCol?.value,
        name: mergeReadonly.value ? undefined : props.item.name,
        htmlFor: mergeReadonly.value
          ? undefined
          : (formItemProps.value?.htmlFor ?? `form-${formKey.value ?? ''}-${props.item.key}`),
        rules: mergeRules(rules, editableTableRules.value),
      })
    })

    const clearOnChange = (newValue: any) => {
      const { clear } = props.item.linkage ?? {}
      if (clear) {
        const clearNamePaths = runFunction(clear, newValue, formData.value, rowData?.value) ?? []
        if (clearNamePaths.length > 0) {
          let changed = false
          clearNamePaths.forEach((namePath) => {
            const formPath = covertFormName(namePath)
            if (!formPath || formPath.length === 0) return
            const path = isList
              ? [...(listName?.value ?? [])!, ...formPath]
                  .filter((item) => item !== undefined)
                  .flat(1)
              : formPath
            const value = get(formData.value, path!)
            if (typeof value !== 'undefined') {
              set(formData.value, path!, undefined)
              action.clearValidate(path!.map(String))
              changed = true
            }
          })
          if (changed) {
            formDataVersion.value++
          }
        }
      }
    }

    const fieldProps = computed(() => {
      const raw = props.item.fieldProps
      const baseProps = runFunction(raw ?? {}, formData.value, action, rowData?.value)
      const disabled = runFunction(
        props.item.disabled ?? baseProps?.disabled,
        formData.value,
        rowData?.value,
      )
      const mergeProps = {
        ...baseProps,
        id: baseProps?.id ?? `form-${formKey.value ?? ''}-${props.item.key}`,
        disabled: shouldApplyLinkageDisabled(
          disabled,
          allDisabledKeys.value.includes(fieldLinkageKey.value),
        ),
        placeholder: props.item.placeholder ?? baseProps?.placeholder,
        options: props.item.options ?? baseProps?.options ?? baseProps?.treeData,
        allowClear: props.item.allowClear ?? baseProps?.allowClear ?? true,
      }

      return omitUndefined({
        valueEnum: props.item.valueEnum,
        dependencies: props.item.dependencies,
        readonly: mergeReadonly.value,
        readonlyProps: mergeReadonlyProps.value,
        request: props.item.request,
        params: props.item.params,
        onChange: (value: any, ...args) => {
          clearOnChange(value)
          onValueChange(value)
          formItemRef.value?.onFieldChange?.()
          props.item.onChange?.(value, ...args, action)
        },
        ...(fieldPropsMap[fieldType.value]
          ? pickKeys(mergeProps, [...fieldPropsMap[fieldType.value]!, 'style', 'class'])
          : mergeProps),
      })
    })

    const fieldStyle = computed(() => {
      const newStyle = {
        ...fieldProps.value?.style,
      }

      if (props.item.width && !fieldWidthSizeMap[props.item.width]) {
        newStyle.width = isNumber(props.item.width) ? props.item.width + 'px' : props.item.width
      } else if (mergeGrid?.value) {
        newStyle.maxWidth = '100%'
        newStyle.width = '100%'
      }

      if (isIgnoreWidth.value) Reflect.deleteProperty(newStyle, 'width')

      return omitUndefined(newStyle)
    })

    const fieldClassName = computed(() => {
      const isSizeEnum = props.item.width && fieldWidthSizeMap[props.item.width]
      const className = {
        [`${prefixCls}-field`]: !!isSizeEnum,
        [`${prefixCls}-field-${props.item.width}`]: isSizeEnum && !isIgnoreWidth.value,
      }
      if (props.item.className) {
        className[props.item.className] = true
      }
      return className
    })

    const slotsGetter = computed(() => {
      const temp = {}
      SLOT_NAMES.forEach((name) => {
        const slot = getSlot(formItemProps.value[name], formSlotsContext)
        if (slot) {
          temp[name] = () => (
            <RenderVNode
              vnode={slot}
              props={{ formData: formData.value, rowData: rowData?.value }}
            />
          )
        }
      })
      if (props.item.title) {
        const extraRender = getSlot(props.item.extra?.label, formSlotsContext)
        temp['label'] = () => (
          <>
            <div class={`${prefixCls}-item-title`} style={formItemProps.value.titleStyles}>
              <FormTitle
                title={props.item.title}
                tooltip={props.item.tooltip}
                readonly={mergeReadonly.value}
              />
            </div>
            <div class={`${prefixCls}-item-title-extra`}>
              <RenderVNode
                vnode={extraRender}
                props={{ formData: formData.value, rowData: rowData?.value }}
              />
            </div>
          </>
        )
      }
      return temp
    })

    let linkageInitialized = false
    watch(
      fieldValue,
      (newValue) => {
        const { linkage } = props.item
        const sourceKey = fieldLinkageKey.value
        if (linkage && sourceKey) {
          const { hidden, disabled, request } = linkage
          if (hidden) {
            const hiddenKeys = runFunction(hidden, newValue, formData.value, rowData?.value) ?? []
            if (!isEqual(hiddenKeys, linkageHiddenKeys.value)) {
              updateHiddenKeys(
                sourceKey,
                isList ? hiddenKeys.map((key) => `${listKey}_${key}`) : hiddenKeys,
              )
            }
          }

          if (disabled) {
            const disabledKeys =
              runFunction(disabled, newValue, formData.value, rowData?.value) ?? []
            if (!isEqual(disabledKeys, linkageDisabledKeys.value)) {
              updateDisabledKeys(
                sourceKey,
                isList ? disabledKeys.map((key) => `${listKey}_${key}`) : disabledKeys,
              )
            }
          }

          if (request && linkageInitialized) {
            const requestKeys = runFunction(request, newValue, formData.value, rowData?.value) ?? []
            if (requestKeys.length > 0) {
              const targetKeys = requestKeys.map(String)
              updateRequestKeys(isList ? targetKeys.map((key) => `${listKey}_${key}`) : targetKeys)
            }
          }
        }
        linkageInitialized = true
      },
      {
        immediate: true,
      },
    )

    watch(fieldRef, () => {
      props.item.onInit?.(fieldRef.value)
    })

    watch(mergeReadonly, () => {
      if (mergeReadonly.value) {
        action.clearValidate(props.item.name)
      }
    })

    watch(
      () => restItemProps.value?.rules,
      (newRules, oldRules) => {
        if (!isEqual(newRules, oldRules)) {
          action.clearValidate(props.item.name)
        }
      },
    )

    return () => {
      const renderFormItem = getSlot(props.item.renderFormItem, formSlotsContext)
      const extraRender = getSlot(props.item.extra?.item, formSlotsContext)
      const FieldComponent: any = resolveFieldComponent(fieldType.value)
      if (
        !builtinFieldMap[fieldType.value] &&
        !(fieldType.value in defaultFieldRegistry.customFieldMap.value) &&
        process.env.NODE_ENV !== 'production'
      ) {
        console.warn(`[ProForm] 未注册的 fieldType: "${fieldType.value}"，已回退为 text`)
      }
      const ResolvedFieldComponent: any = FieldComponent ?? builtinFieldMap.text
      let defaultDom = (
        <ResolvedFieldComponent
          ref={fieldRef}
          value={fieldValue.value}
          {...fieldProps.value}
          style={fieldStyle.value}
          class={fieldClassName.value}
          onPressEnter={(e: KeyboardEvent) => {
            fieldProps.value.onPressEnter?.(e)
            onPressEnter?.(e)
          }}
          onKeydown={(e: KeyboardEvent) => {
            fieldProps.value.onKeydown?.(e)
            // ant-design-vue 的 Input 没有 onPressEnter，需从 keydown 识别回车
            if (e.key === 'Enter') {
              fieldProps.value.onPressEnter?.(e)
              onPressEnter?.(e)
            }
          }}
        />
      )
      if (renderFormItem) {
        defaultDom = (
          <RenderVNode
            vnode={renderFormItem}
            props={{
              style: fieldStyle.value,
              class: fieldClassName.value,
              value: fieldValue.value,
              fieldProps: fieldProps.value,
              onChange: fieldProps.value.onChange,
              defaultDom,
              formData: formData.value,
              rowData: rowData?.value,
              action,
              listName: listName?.value,
              name: props.item.name,
            }}
          />
        )
      }

      if (extraRender) {
        defaultDom = (
          <div style="display: flex; flex-direction: row; justify-content: flex-start; align-items: center;">
            {defaultDom}
            <div style="margin-inline-start: 5px; flex-shrink: 0;">
              <RenderVNode
                vnode={extraRender}
                props={{
                  formData: formData.value,
                  listName: listName?.value,
                  name: props.item.name,
                  rowData: rowData?.value,
                }}
              />
            </div>
          </div>
        )
      }

      const formItemDom = (
        <Form.Item
          ref={formItemRef}
          {...restItemProps.value}
          class={[restItemProps.value?.class, mergeReadonly.value && `${prefixCls}-item-readonly`]}
          v-slots={slotsGetter.value}
        >
          {defaultDom}
        </Form.Item>
      )

      const render = getSlot(props.item.render, formSlotsContext)
      return (
        <FormColWrapper colProps={props.item.colProps} grid={mergeGrid.value}>
          {render ? (
            <RenderVNode
              vnode={render}
              props={{
                formData: formData.value,
                defaultDom: formItemDom,
                rowData: rowData?.value,
              }}
            />
          ) : (
            formItemDom
          )}
        </FormColWrapper>
      )
    }
  },
})
