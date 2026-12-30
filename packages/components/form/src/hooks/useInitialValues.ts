/*
 * @Author: shen
 * @Date: 2023-08-11 08:34:34
 * @LastEditors: shen
 * @LastEditTime: 2025-12-01 10:00:00
 * @Description:
 */
import type { ProFormPropsType, Entity } from '../type'

import { onMounted, onUnmounted, ref, shallowRef } from 'vue'
import { FETCH_ABORTED, useFetchData } from './useFetchData'
import { merge } from '@pro-design-vue/utils'
import { readUrlValues } from '../utils/syncToUrl'

export const useInitialValues = (props: ProFormPropsType) => {
  const hasInitial = ref(true)
  const requestLoading = ref(false)
  const urlValues = readUrlValues(props.syncToUrl)
  const initialValues = shallowRef<Entity>(
    props.syncToUrlAsImportant
      ? merge({}, props.initialValues, urlValues)
      : merge({}, urlValues, props.initialValues),
  )
  const fetchData = useFetchData({ request: props.request })
  let unmounted = false

  onMounted(async () => {
    if (props.request && !props.requestAbort) {
      hasInitial.value = true
      requestLoading.value = true
      try {
        const initialData = await fetchData(props.params)
        if (!unmounted) {
          initialValues.value = merge({}, initialValues.value, initialData) ?? {}
        }
      } catch (error) {
        if (error !== FETCH_ABORTED) {
          console.error(error)
        }
      } finally {
        if (!unmounted) {
          hasInitial.value = false
          requestLoading.value = false
        }
      }
    }
  })

  onUnmounted(() => {
    unmounted = true
    fetchData.cancel()
  })

  return { initialValues, hasInitial, requestLoading }
}
