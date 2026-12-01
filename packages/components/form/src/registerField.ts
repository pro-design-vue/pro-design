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

export const registerField = (customFieldType: string, fieldComponent: any) => {
  if (!isString(customFieldType)) {
    return
  }
  const normalizedType = normalizeFieldType(customFieldType)
  if (!fieldComponentMap[normalizedType]) {
    fieldComponentMap[normalizedType] = fieldComponent
  }
  if (customFieldType !== normalizedType && !fieldComponentMap[customFieldType]) {
    fieldComponentMap[customFieldType] = fieldComponent
  }
}
