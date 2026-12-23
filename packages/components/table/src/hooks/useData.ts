/*
 * @Author: shen
 * @Date: 2022-11-05 14:00:27
 * @LastEditors: shen
 * @LastEditTime: 2025-09-01 10:54:47
 * @Description:
 */
import type { FlatRecord, Key, ProTableProps } from '../components/interface'
import type { Ref } from 'vue'

import { shallowRef, watch } from 'vue'
import { getTableSliceEndIndex } from '../utils/virtual'

export default function useData(
  _props: ProTableProps,
  rowPosition: Ref<number[]>,
  flattenData: Ref<FlatRecord[]>,
  startIndex: Ref<number>,
  endIndex: Ref<number>,
  draggingRowKey: Ref<Key | null>,
  useAnimate: Ref<boolean>,
  getRowFlattenIndexByKey: (key: Key) => number | undefined,
): {
  data: Ref<any[]>
  pos: Ref<number[]>
} {
  const data = shallowRef<any[]>([])
  const pos = shallowRef<number[]>([])
  let rowKeyIndexMap: Record<Key, number> = {}
  let exchange = true

  watch(
    [rowPosition, startIndex, endIndex],
    () => {
      if (flattenData.value.length !== rowPosition.value.length) {
        return
      }
      const lastIndex = getTableSliceEndIndex(_props, startIndex.value, endIndex.value)
      const sliceData = flattenData.value?.slice(startIndex.value, lastIndex) || []
      const sliceRowPosition = rowPosition.value.slice(startIndex.value, lastIndex) || []
      const flattenIndex = getRowFlattenIndexByKey(draggingRowKey.value as Key) as number

      if (
        flattenData.value[flattenIndex] &&
        (flattenIndex < startIndex.value || flattenIndex >= lastIndex)
      ) {
        sliceData.push(flattenData.value[flattenIndex])
        sliceRowPosition.push(rowPosition.value[flattenIndex]!)
      }

      // 稳定槽位行回收：窗口平移时留存行保持原下标，只让新进入的行复用离开窗口的槽位。
      // 旧实现只要有一个 key 的槽位变化就清空整张映射，导致滚 1 行也把全窗口行组件全部重建；
      // BodyRows.vue 用下标作 key、BodyRow 以绝对 pos 定位，槽位稳定即可跳过未变化行的 patch。
      const slotCount = Math.max(data.value.length, sliceData.length)
      const newData: any[] = new Array(slotCount)
      const newPos: number[] = new Array(slotCount)
      const newRowKeyIndexMap: Record<Key, number> = {}
      const occupied = new Set<number>()

      for (let i = 0; i < sliceData.length; i++) {
        const record = sliceData[i]!
        const oldIndex = rowKeyIndexMap[record.rowKey]
        if (oldIndex !== undefined && oldIndex < slotCount && !occupied.has(oldIndex)) {
          newData[oldIndex] = record
          newPos[oldIndex] = sliceRowPosition[i]!
          newRowKeyIndexMap[record.rowKey] = oldIndex
          occupied.add(oldIndex)
        }
      }

      const freeSlots: number[] = []
      for (let slot = 0; slot < slotCount; slot++) {
        if (!occupied.has(slot)) freeSlots.push(slot)
      }
      const pending: [FlatRecord, number][] = []
      for (let i = 0; i < sliceData.length; i++) {
        const record = sliceData[i]!
        if (!(record.rowKey in newRowKeyIndexMap)) {
          pending.push([record, sliceRowPosition[i]!])
        }
      }
      if (draggingRowKey.value !== undefined && useAnimate.value && pending.length) {
        if (exchange) {
          pending.push(pending.shift()!)
        }
        exchange = !exchange
      }
      pending.forEach(([record, rowPos], i) => {
        const slot = freeSlots[i]!
        newData[slot] = record
        newPos[slot] = rowPos
        newRowKeyIndexMap[record.rowKey] = slot
      })

      while (newData.length && newData[newData.length - 1] === undefined) {
        newData.pop()
        newPos.pop()
      }
      rowKeyIndexMap = newRowKeyIndexMap
      data.value = newData
      pos.value = newPos
    },
    { immediate: true },
  )
  return { data, pos }
}
