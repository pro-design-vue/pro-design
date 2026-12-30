/*
 * @Description: 字段注册公开 API，实际实现见 registry/fieldRegistry
 */
export {
  registerField,
  unregisterField,
  resolveFieldComponent,
  getFieldComponent,
  createFieldRegistry,
} from './registry/fieldRegistry'
export type { FieldRegistry } from './registry/fieldRegistry'
