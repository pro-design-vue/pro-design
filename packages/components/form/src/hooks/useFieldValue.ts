/*
 * @Author: shen
 * @Date: 2022-06-10 15:44:38
 * @LastEditors: shen
 * @LastEditTime: 2025-11-04 18:06:05
 * @Description:
 */
import type { ComputedRef, Ref } from 'vue'
import type { NamePath, SearchConvertKeyFn, SearchTransformKeyFn } from '../type'

import { shallowRef, watch } from 'vue'
import { useInjectForm } from '../context/FormContext'
import { set, get, cloneDeep } from '@pro-design-vue/utils'
import { createFieldModelValue } from '../utils/fieldValue'

export function useFieldValue<T>({
  namePath,
  initialValue,
  convertValue,
}: {
  isList?: boolean
  namePath: ComputedRef<NamePath>
  initialValue?: any
  convertValue?: SearchConvertKeyFn
  transform?: SearchTransformKeyFn
}): {
  fieldValue: Ref<T | undefined>
  onValueChange: (value: T) => void
} {
  const fieldValue = shallowRef<T | undefined>()

  const { formData, formDataVersion, initialValues } = useInjectForm()

  const modelValue = createFieldModelValue<T>(formData, namePath)

  const onValueChange = (value: T) => {
    set(formData.value, namePath.value, value)
    formDataVersion.value++
  }

  watch(
    modelValue,
    (newValue) => {
      fieldValue.value = newValue
    },
    {
      immediate: true,
    },
  )

  const initFieldInitialValue = () => {
    if (typeof modelValue.value === 'undefined' && typeof initialValue !== 'undefined') {
      const value = convertValue ? (convertValue(initialValue, namePath.value) as T) : initialValue
      set(initialValues?.value ?? {}, namePath.value, cloneDeep(initialValue))
      set(formData.value, namePath.value, cloneDeep(value))
      fieldValue.value = get(formData.value, namePath.value) as T
    }
  }
  initFieldInitialValue()

  return {
    fieldValue,
    onValueChange,
  }
}
