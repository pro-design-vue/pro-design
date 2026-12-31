/*
 * @Author: shen
 * @Date: 2022-11-05 12:49:15
 * @LastEditors: shen
 * @LastEditTime: 2025-09-02 17:20:46
 * @Description:
 */
import type { FlatRecord, Key, ProTableProps } from '../components/interface'
import type { Ref } from 'vue'
import type { KeyEntities } from './useFlattenRecords'

import { ref, shallowRef, computed, watch, watchEffect, onBeforeUnmount } from 'vue'
import { isNumber } from 'lodash-es'
import raf from '../utils/raf'
import devWarning from '../utils/devWarning'
import FenwickTree from '../utils/fenwickTree'
import type { MergeSpanHelper } from './useMergeSpan'

export interface CalType {
  rowPosition: Ref<number[]>
  rowHeights: Ref<Record<Key, number>>
  mergedRowHeights: Ref<Record<Key, number>>
  viewportHeight: Ref<number>
  addHeight: (rowKey: Key, subKey: Key, colUniKey: string, height: number) => void
  addRowHeight: (rowUniKey: string, rowKey: Key, height: number) => void
  removeRowHeight: (rowUniKey: string) => void
  startIndex: Ref<number>
  endIndex: Ref<number>
  getRowHeight: (fromIndex: number, rowSpan?: number) => number
  getRowPositionByKey: (key: Key) => number | undefined
}
export default function useCal(
  props: ProTableProps,
  flattenData: Ref<FlatRecord[]>,
  scrollHeight: Ref<number>,
  scrollTop: Ref<number>,
  virtual: Ref<boolean>,
  keyEntities: Ref<KeyEntities>,
  /** 可选：虚拟滚动下合并单元格锚点回补（不传则保持原有窗口计算，零额外开销） */
  mergeSpan?: MergeSpanHelper,
): CalType {
  const rowPosition = shallowRef<number[]>([])
  const rowHeights = shallowRef<Record<Key, number>>({})
  const cacheRowHeights: Record<Key, number> = {}
  const mergedRowHeights = shallowRef<Record<Key, number>>({})
  const viewportHeight = ref(0)

  // 行高前缀和索引：行高变化时仅增量修正受影响行，并对视口上方的行补偿
  // scrollTop，避免可见内容跳动或底部留白。
  let heights: number[] = []
  let ft = new FenwickTree([])
  let rowKeyToIndex = new Map<Key, number>()

  const currentSizeHeight = computed(() =>
    props.size === 'small' ? 39 : props.size === 'middle' ? 47 : 55,
  )
  const mergeRowHeight = computed(() =>
    props.size === 'small'
      ? props.rowHeight || 39
      : props.size === 'middle'
        ? props.rowHeight || 47
        : props.rowHeight || 55,
  )

  let x2: any

  const startIndex = ref(0)
  const endIndex = ref(-1)

  const newScrollTop = ref(0)
  watch(
    scrollTop,
    () => {
      newScrollTop.value = scrollTop.value
    },
    { immediate: true },
  )

  // 以「行索引 ±1 行」作为缓冲，而非固定像素缓冲。
  // ft.getBound(pos) 返回累高 <= pos 的最大行索引，O(log n) 定位窗口边界。
  watchEffect(() => {
    if (
      flattenData.value.length === rowPosition.value.length &&
      ft.size === rowPosition.value.length
    ) {
      const len = rowPosition.value.length
      if (virtual.value) {
        if (scrollHeight.value) {
          const firstVisibleIndex = ft.getBound(newScrollTop.value)
          let newStartIndex = firstVisibleIndex - 1
          newStartIndex = newStartIndex < 0 ? 0 : newStartIndex
          let newEndIndex = ft.getBound(newScrollTop.value + scrollHeight.value) + 1
          newEndIndex = newEndIndex > len - 1 ? len - 1 : newEndIndex
          // 合并单元格锚点回补：仅存在自定义渲染列时才探测，普通表格只经过一次布尔判断
          if (mergeSpan?.hasMergeCandidate.value) {
            const maxLookBack = Math.max(500, (newEndIndex - newStartIndex + 1) * 4)
            newStartIndex = mergeSpan.findMergeAnchoredStart(
              newStartIndex,
              maxLookBack,
              firstVisibleIndex,
            )
          }
          startIndex.value = newStartIndex
          endIndex.value = newEndIndex
        } else {
          startIndex.value = 0
          endIndex.value = -1
        }
      } else {
        startIndex.value = 0
        endIndex.value = len - 1
      }
    }
  })

  const currentRowHeights = shallowRef<Record<Key, number>>({})
  const isUpdate = ref(false)
  let isUpdateTimer: ReturnType<typeof setTimeout> | undefined
  const scheduleIsUpdate = () => {
    clearTimeout(isUpdateTimer)
    isUpdateTimer = setTimeout(() => {
      isUpdate.value = true
    })
  }
  scheduleIsUpdate()

  const isRaf = ref(true)
  const autoRowHeightsMap = shallowRef<Record<string, { rowKey: Key; height: number }>>({})
  let rowHeightRaf: any

  const materializePositions = () => {
    const len = heights.length
    const newRowPosition: number[] = new Array(len)
    let acc = 0
    for (let i = 0; i < len; i++) {
      newRowPosition[i] = acc
      acc += heights[i]!
    }
    viewportHeight.value = acc
    rowPosition.value = newRowPosition
  }

  const applyHeightChanges = (changedRowKeys: Set<Key>) => {
    const data = flattenData.value
    if (data.length !== heights.length) return
    const defaultHeight = currentSizeHeight.value
    const crhs = currentRowHeights.value
    const rhs = rowHeights.value
    const mrhs = mergedRowHeights.value
    let anyDelta = false
    let mergedDirty = false
    for (const rowKey of changedRowKeys) {
      const index = rowKeyToIndex.get(String(rowKey))
      if (index === undefined) continue
      const rowHeight =
        rhs[rowKey] !== undefined
          ? rhs[rowKey]
          : crhs[rowKey] === undefined
            ? mrhs[rowKey]
            : crhs[rowKey]
      const resolved = rowHeight === undefined ? defaultHeight : rowHeight
      const old = heights[index]!
      const delta = resolved - old
      if (delta !== 0) {
        const topBefore = ft.prefixSum(index)
        ft.add(index, delta)
        heights[index] = resolved
        // 视口上方（行顶在 scrollTop 之上）的行变高/变矮时补偿 scrollTop，
        // 保持当前可见内容锚定不动；视口内的行不加补偿，避免滚动条反向跳动。
        if (topBefore < scrollTop.value) {
          scrollTop.value = Math.max(0, scrollTop.value + delta)
        }
        anyDelta = true
      }
      if (mrhs[rowKey] !== rowHeight) {
        mrhs[rowKey] = rowHeight as number
        mergedDirty = true
      }
    }
    if (mergedDirty) mergedRowHeights.value = { ...mrhs }
    if (anyDelta) materializePositions()
  }

  const updateRowHeight = () => {
    raf.cancel(rowHeightRaf)
    rowHeightRaf = raf(() => {
      const rowHeights = currentRowHeights.value
      const autoRowHeights: Record<Key, number> = {}
      const changedRowKeys = new Set<Key>()
      Object.values(autoRowHeightsMap.value).forEach(({ rowKey, height }) => {
        autoRowHeights[rowKey] = autoRowHeights[rowKey] || 0
        if (height > autoRowHeights[rowKey]) {
          autoRowHeights[rowKey] = height
        }
      })
      for (const [rowKey, height] of Object.entries(autoRowHeights)) {
        // autoHeight 列只应按内容撑开行高，不应把行高压到低于 size 默认行高；
        // 否则同行未开启 autoHeight 的编辑容器会超出单元格被裁切上下边框
        const finalHeight = Math.max(currentSizeHeight.value, height)
        if (rowHeights[rowKey] !== finalHeight) {
          rowHeights[rowKey] = finalHeight
          changedRowKeys.add(rowKey)
        }
      }
      // 已移除自动行高登记的行回退到默认行高，避免退出编辑态后行高只增不减
      for (const rowKey of Object.keys(rowHeights)) {
        if (autoRowHeights[rowKey] === undefined) {
          delete rowHeights[rowKey]
          delete mergedRowHeights.value[rowKey]
          changedRowKeys.add(rowKey)
        }
      }
      if (changedRowKeys.size) {
        currentRowHeights.value = rowHeights
        applyHeightChanges(changedRowKeys)
      }
    })
  }

  let refreshRaf: any
  watch(
    [startIndex, endIndex, isUpdate],
    ([newStartIndex, newEndIndex], [oldStartIndex, oldEndIndex]) => {
      if (!isUpdate.value) {
        isRaf.value = true
      } else {
        isRaf.value = newStartIndex === oldStartIndex && newEndIndex === oldEndIndex
      }
    },
  )

  watch([rowHeights, flattenData, mergeRowHeight], () => {
    raf.cancel(refreshRaf)
    refreshRaf = raf(
      () => {
        const defaultHeight = currentSizeHeight.value
        const crhs = currentRowHeights.value
        const rhs = rowHeights.value
        const mrhs = mergedRowHeights.value
        const data = flattenData.value
        const len = data.length
        const newMergedRowHeights = {}
        const newHeights: number[] = new Array(len)
        const newRowKeyToIndex = new Map<Key, number>()
        let newViewportHeight = 0
        const newRowPosition: number[] = new Array(len)
        for (let i = 0; i < len; i++) {
          const { rowKey } = data[i]!
          const rowHeight =
            rhs[rowKey] !== undefined
              ? rhs[rowKey]
              : crhs[rowKey] === undefined
                ? mrhs[rowKey]
                : crhs[rowKey]
          const resolvedHeight = rowHeight === undefined ? defaultHeight : rowHeight

          newMergedRowHeights[rowKey] = rowHeight
          newHeights[i] = resolvedHeight
          newRowKeyToIndex.set(String(rowKey), i)
          newRowPosition[i] = newViewportHeight
          newViewportHeight += resolvedHeight
        }
        heights = newHeights
        ft = new FenwickTree(newHeights)
        rowKeyToIndex = newRowKeyToIndex
        mergedRowHeights.value = newMergedRowHeights
        viewportHeight.value = newViewportHeight
        rowPosition.value = newRowPosition
      },
      isRaf.value ? 0 : 1,
    )
  })

  onBeforeUnmount(() => {
    clearTimeout(isUpdateTimer)
    raf.cancel(rowHeightRaf)
    raf.cancel(refreshRaf)
  })

  const calculationRowHeights = (data: FlatRecord[]) => {
    const newRowHeights: Record<Key, number> = {}
    const defaultHeight = currentSizeHeight.value
    const newCacheRowHeights = {}
    const newCurrentRowHeights: Record<Key, number> = {}
    const crhs = currentRowHeights.value
    const len = data.length
    if (typeof props.rowHeight == 'function') {
      for (let i = 0; i < len; i++) {
        const { record, rowKey, isExpandRow = false } = data[i]!
        let rowHeight = props.rowHeight(record, isExpandRow, defaultHeight)
        rowHeight = isNumber(rowHeight) ? rowHeight : undefined
        newRowHeights[rowKey] = rowHeight!
        newCacheRowHeights[rowKey] = rowKey in cacheRowHeights ? cacheRowHeights[rowKey] : undefined
        newCurrentRowHeights[rowKey] = rowHeight ?? crhs[rowKey] ?? 0
      }
    } else {
      let rowHeight = props.rowHeight
      if (isNumber(rowHeight)) {
        for (let i = 0; i < len; i++) {
          const { rowKey, isExpandRow = false } = data[i]!
          isExpandRow && (rowHeight = undefined)
          newRowHeights[rowKey] = rowHeight!
          newCacheRowHeights[rowKey] =
            rowKey in cacheRowHeights ? cacheRowHeights[rowKey] : undefined
          newCurrentRowHeights[rowKey] = rowHeight ?? crhs[rowKey] ?? 0
        }
      } else {
        for (let i = 0; i < len; i++) {
          const { rowKey } = data[i]!
          newRowHeights[rowKey] = undefined as any
          newCacheRowHeights[rowKey] =
            rowKey in cacheRowHeights ? cacheRowHeights[rowKey] : undefined
          newCurrentRowHeights[rowKey] = crhs[rowKey]!
        }
      }
    }
    rowHeights.value = newRowHeights
    // cacheRowHeights.value = newCacheRowHeights
    currentRowHeights.value = newCurrentRowHeights
  }

  watch(
    [flattenData, mergeRowHeight],
    ([newFlattenData]) => {
      calculationRowHeights(newFlattenData || [])
      isUpdate.value = false
      scheduleIsUpdate()
    },
    { immediate: true },
  )

  return {
    rowPosition,
    rowHeights,
    viewportHeight,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    addHeight: (rowKey: Key, subKey: Key, colUniKey: string, height: number) => {
      raf.cancel(x2)
    },
    mergedRowHeights,
    startIndex,
    endIndex,
    getRowHeight: (fromIndex, rowSpan = 1) => {
      const data = flattenData.value
      const maxIndex = Math.min(data.length - 1, fromIndex + rowSpan - 1)
      let rowHeight = 0
      const mrhs = mergedRowHeights.value
      for (let i = fromIndex; i <= maxIndex; i++) {
        const { rowKey } = data[i]!
        rowHeight += mrhs[rowKey] === undefined ? currentSizeHeight.value : mrhs[rowKey]
      }
      return rowHeight
    },
    addRowHeight: (rowUniKey, rowKey, height) => {
      const rowHeight: Record<string, any> = autoRowHeightsMap.value[rowUniKey] || {}
      if (rowHeight.rowKey !== rowKey || rowHeight.height !== height) {
        autoRowHeightsMap.value[rowUniKey] = { rowKey, height }
        updateRowHeight()
      }
    },
    removeRowHeight: (rowUniKey) => {
      if (autoRowHeightsMap.value[rowUniKey]) {
        delete autoRowHeightsMap.value[rowUniKey]
        updateRowHeight()
      }
    },
    getRowPositionByKey: (key: Key) => {
      const index = keyEntities.value[key]?.flattenIndex
      if (index === undefined) {
        devWarning(false, 'scrollTo', `\`rowKey = ${key}\` is Invalid`)
        return
      }
      return rowPosition.value[index]
    },
  }
}
