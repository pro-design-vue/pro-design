import dayjs from 'dayjs'
import { toRaw } from 'vue'
import { cloneDeep, isEqual, isObject } from '@pro-design-vue/utils'

export function cloneFormValues<T>(values: T): T {
  return cloneDeep(toRaw(values)) as T
}

const isPlainRecord = (value: any): value is Record<string, any> =>
  isObject(value) && !dayjs.isDayjs(value) && !value._isAMomentObject

/** 对比前后两份表单值，返回发生变化的字段路径（结构对齐 antd Form 的 changedValues） */
export function diffFormValues<T extends Record<string, any>>(
  prev: T,
  next: T,
): Partial<T> {
  const changed: Record<string, any> = {}
  const keys = new Set([...Object.keys(prev ?? {}), ...Object.keys(next ?? {})])
  keys.forEach((key) => {
    const prevValue = prev?.[key]
    const nextValue = next?.[key]
    if (isEqual(prevValue, nextValue)) return
    if (isPlainRecord(prevValue) && isPlainRecord(nextValue)) {
      const nested = diffFormValues(prevValue, nextValue)
      if (Object.keys(nested).length > 0) changed[key] = nested
    } else {
      changed[key] = nextValue
    }
  })
  return changed as Partial<T>
}
