import { kebabToCamelCase } from '@pro-design-vue/utils'

export function normalizeFieldType(fieldType: string): string {
  return fieldType.includes('-') ? kebabToCamelCase(fieldType) : fieldType
}
