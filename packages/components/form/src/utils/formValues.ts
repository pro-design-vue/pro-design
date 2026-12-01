import { toRaw } from 'vue'
import { cloneDeep } from '@pro-design-vue/utils'

export function cloneFormValues<T>(values: T): T {
  return cloneDeep(toRaw(values)) as T
}
