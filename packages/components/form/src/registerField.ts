/*
 * @Author: shen
 * @Date: 2023-08-17 11:15:59
 * @LastEditors: shen
 * @LastEditTime: 2025-07-26 11:42:22
 * @Description:
 */
import { isString } from '@pro-design-vue/utils'
import { fieldComponentMap } from './fieldMap'
import { normalizeFieldType } from './utils/fieldType'

import type { Component } from 'vue'

/** 注册自定义字段组件；同类型重复注册时覆盖旧实现 */
export const registerField = (customFieldType: string, fieldComponent: Component) => {
  if (!isString(customFieldType) || !fieldComponent) {
    return
  }
  const normalizedType = normalizeFieldType(customFieldType)
  fieldComponentMap[normalizedType] = fieldComponent
  if (customFieldType !== normalizedType) {
    fieldComponentMap[customFieldType] = fieldComponent
  }
}

/** 注销自定义字段组件，恢复默认分派行为 */
export const unregisterField = (customFieldType: string) => {
  if (!isString(customFieldType)) return
  const normalizedType = normalizeFieldType(customFieldType)
  delete fieldComponentMap[normalizedType]
  delete fieldComponentMap[customFieldType]
}
