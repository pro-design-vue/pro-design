/*
 * @Author: shen
 * @Date: 2022-06-14 14:02:10
 * @LastEditors: shen
 * @LastEditTime: 2025-10-24 15:45:29
 * @Description:
 */
import type { Ref, ComputedRef } from 'vue'
import type {
  RequestOptionsType,
  ProFormItemType,
  ProFieldValueEnumType,
  ProValueEnumMap,
} from '../type'
import type { DebouncedFunc } from 'lodash-unified'

import { ref, watch, computed, onMounted, onUnmounted } from 'vue'
import { useInjectForm } from '../context/FormContext'
import { useInjectFormFieldKey } from '../context/FormFieldContext'
import { FETCH_ABORTED, useFetchData } from './useFetchData'
import { useInjectFormList } from '../context/FormListContext'
import { debounce, get, isEqual, merge, runFunction } from '@pro-design-vue/utils'
import { useState } from '@pro-design-vue/hooks'
import {
  formatOptions,
  normalizeFieldRequestResult,
  resolveValueEnum,
  setDependencyParam,
  shouldTrackDependencyValue,
} from '../utils/fieldOptions'

export { formatOptions }

type SelectOptionType = Partial<RequestOptionsType>[]

function getType(obj: any) {
  // @ts-ignore
  const type = Object.prototype.toString
    .call(obj)
    .match(/^\[object (.*)\]$/)[1]
    .toLowerCase()
  if (type === 'string' && typeof obj === 'object') return 'object'
  if (obj === null) return 'null'
  if (obj === undefined) return 'undefined'
  return type
}

export const ObjToMap = (value: ProFieldValueEnumType | undefined): ProValueEnumMap => {
  if (getType(value) === 'map') {
    return value as ProValueEnumMap
  }
  return new Map(Object.entries(value ?? {}))
}

export const fieldParsingValueEnumToArray = (
  valueEnumParams: ProFieldValueEnumType,
): SelectOptionType => {
  const enumArray: Partial<
    RequestOptionsType & {
      text: string
      /** 是否禁用 */
      disabled?: boolean
    }
  >[] = []
  const valueEnum = ObjToMap(valueEnumParams)

  valueEnum.forEach((_, key) => {
    const value = (valueEnum.get(key) ?? valueEnum.get(`${key}`)) as {
      text: string
      disabled?: boolean
    }

    if (!value) {
      return
    }

    if (typeof value === 'object' && value?.text) {
      enumArray.push({
        text: value?.text as unknown as string,
        value: key,
        label: value?.text as unknown as string,
        disabled: value.disabled,
      })
      return
    }
    enumArray.push({
      text: value as unknown as string,
      value: key,
      label: value as unknown as string,
    })
  })
  return enumArray
}

export function useFieldOptions({
  options,
  request,
  params,
  valueEnum,
  fieldNames: fieldNamesConfig,
  dependencies,
  paginationConfig,
}: {
  options?: ProFormItemType['options']
  request?: ProFormItemType['request']
  params?: ProFormItemType['params']
  valueEnum?: ProFormItemType['valueEnum']
  fieldNames?: Record<string, any>
  dependencies?: ProFormItemType['dependencies']
  paginationConfig?: ComputedRef<null | Record<string, any>>
}): {
  loading: Ref<boolean>
  total: Ref<number>
  fieldNames: ComputedRef<Record<string, any>>
  mergeOptions: Ref<SelectOptionType>
  requestOptions: DebouncedFunc<() => Promise<void>>
  innerParams: Ref<Record<string, any>>
  setInnerParams: (val: Record<string, any>) => void
} {
  const { formData, refreshTokens } = useInjectForm()
  const fieldKey = useInjectFormFieldKey()
  const { index, rowData } = useInjectFormList()
  const loading = ref(true)
  const total = ref(0)
  const runOptions = computed(() => runFunction(options, formData.value, rowData?.value))
  const mergeOptions = ref<SelectOptionType>([])
  const setMergeOptions = (options: SelectOptionType) => {
    if (!isEqual(mergeOptions.value, options)) {
      mergeOptions.value = options
    }
  }
  const fieldNames = computed(() => {
    return { label: 'label', value: 'value', children: 'children', ...fieldNamesConfig }
  })
  const [innerParams, setInnerParams] = useState<Record<string, any>>(
    () => paginationConfig?.value ?? {},
  )
  const mergeParams = computed(() => {
    const query = {}
    if (params) {
      const fieldParams = runFunction(params, formData.value)
      merge(query, fieldParams)
    }
    if (Array.isArray(dependencies)) {
      dependencies.forEach((namePath) => {
        const value = get(formData.value, namePath)
        if (shouldTrackDependencyValue(value)) {
          setDependencyParam(query, namePath, value)
        }
      })
    }
    if (innerParams?.value) {
      merge(query, innerParams?.value)
    }
    return query
  })

  if (paginationConfig?.value && Array.isArray(dependencies)) {
    watch(
      () => dependencies.map((namePath) => get(formData.value, namePath)),
      () => setInnerParams({ ...innerParams.value, current: 1 }),
      { deep: true },
    )
  }

  const runValueEnum = computed(() => resolveValueEnum(valueEnum, formData.value, rowData?.value))
  watch(
    [() => valueEnum, () => runOptions.value, runValueEnum],
    () => {
      if (Array.isArray(runOptions.value) && runOptions.value?.length > 0) {
        setMergeOptions(formatOptions(runOptions.value, fieldNames.value))
      } else {
        setMergeOptions(fieldParsingValueEnumToArray(runValueEnum.value))
      }
    },
    {
      immediate: true,
    },
  )

  const fetchData = useFetchData({ request })
  const requestToken = ref(0)

  const requestOptions = debounce(async () => {
    const token = ++requestToken.value
    loading.value = true
    try {
      const result = await fetchData(mergeParams.value, index?.value)
      if (token !== requestToken.value) return
      const normalized = normalizeFieldRequestResult(result, fieldNames.value)
      total.value = normalized.total
      setMergeOptions(normalized.options)
    } catch (error) {
      if (token !== requestToken.value) return
      if (error !== FETCH_ABORTED) {
        console.error(error)
      }
    } finally {
      if (token === requestToken.value) {
        loading.value = false
      }
    }
  }, 200)

  if (fieldKey && refreshTokens) {
    watch(
      () => refreshTokens.value?.[fieldKey.value],
      (token) => {
        if (token !== undefined && request) requestOptions()
      },
    )
  }

  watch(
    mergeParams,
    () => {
      if (request) {
        requestOptions()
      }
    },
    {
      immediate: true,
    },
  )

  onMounted(() => {
    if (!request) {
      loading.value = false
    }
  })

  onUnmounted(() => {
    requestToken.value += 1
    requestOptions.cancel()
    fetchData.cancel()
  })

  return {
    loading,
    total,
    fieldNames,
    mergeOptions,
    requestOptions,
    innerParams,
    setInnerParams,
  }
}
