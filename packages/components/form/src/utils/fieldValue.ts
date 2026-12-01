import type { ComputedRef, Ref } from 'vue'
import { computed } from 'vue'
import { get } from '@pro-design-vue/utils'
import type { Entity, NamePath } from '../type'

export function createFieldModelValue<T>(
  formData: Ref<Entity>,
  namePath: Ref<NamePath | undefined>,
): ComputedRef<T | undefined> {
  return computed(() => (namePath.value ? get(formData.value, namePath.value) : undefined) as T)
}
