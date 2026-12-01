/*
 * @Author: shen
 * @Date: 2023-08-11 11:10:03
 * @LastEditors: shen
 * @LastEditTime: 2025-12-01 10:00:00
 * @Description:
 */
import type { ProRequestData } from '../type'

import { ref } from 'vue'

export const FETCH_ABORTED = Symbol('form-fetch-aborted')

export interface ProFetchData {
  (params?: Record<string, any>, index?: number): Promise<any>
  cancel: () => void
}

export function useFetchData(props: { request?: ProRequestData }): ProFetchData {
  const abortRef = ref<AbortController | null>(null)

  const cancel = () => {
    abortRef.value?.abort()
    abortRef.value = null
  }

  const fetchData = async (params?: Record<string, any>, index?: number): Promise<any> => {
    cancel()
    const abort = new AbortController()
    abortRef.value = abort
    let abortHandler: (() => void) | undefined

    const abortPromise = new Promise<never>((_, reject) => {
      abortHandler = () => reject(FETCH_ABORTED)
      abort.signal.addEventListener('abort', abortHandler, { once: true })
    })

    try {
      return await Promise.race([props.request?.(params!, index), abortPromise])
    } finally {
      if (abortHandler) {
        abort.signal.removeEventListener('abort', abortHandler)
      }
      if (abortRef.value === abort) {
        abortRef.value = null
      }
    }
  }

  fetchData.cancel = cancel
  return fetchData
}
