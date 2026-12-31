/*
 * 虚拟滚动下的合并单元格窗口修正。
 *
 * 目标：把「起始行已滚出渲染窗口，但 rowSpan 仍覆盖视口」的合并锚点行补回窗口，
 * 使大跨度纵向合并不再出现缺失。
 *
 * 性能约束：
 * - 仅当列配置存在 customRender / customCell（或表格级 customCell）时才启用探测；
 *   普通表格在滚动热路径上只经过一次布尔判断，零额外调用。
 * - 探测按「绝对行索引」缓存，数据/列变化时同步清空；稳态滚动仅做 Map 查询。
 * - 探测在一次性 effect 中执行，避免用户回调内部读取的响应式状态被窗口 watchEffect 订阅。
 */
import type { ComputedRef, Ref } from 'vue'
import type { FinallyColumnType, FlatRecord, ProTableProps } from '../components/interface'

import { computed, effect, isVNode, watch } from 'vue'
import { isArray, isObject } from '@pro-design-vue/utils'
import { getPathValue } from '../utils/util'

interface SpanCacheEntry {
  record: any
  maxRowSpan: number
}

export type MergeSpanHelper = {
  hasMergeCandidate: ComputedRef<boolean>
  findMergeAnchoredStart: (
    rawStartIndex: number,
    maxLookBack: number,
    coverIndex?: number,
  ) => number
  clear: () => void
}

const noopFalse = () => false
const noopAsync = async (): Promise<[any, any[]]> => [undefined, []]

export default function useMergeSpan(
  flattenData: Ref<FlatRecord[]>,
  allColumns?: Ref<FinallyColumnType[]>,
  contextCustomCell?: Ref<ProTableProps['customCell']>,
): MergeSpanHelper {
  const cache = new Map<number, SpanCacheEntry>()

  const hasMergeCandidate = computed(() => {
    if (contextCustomCell?.value) return true
    const cols = allColumns?.value
    if (!cols?.length) return false
    for (let i = 0; i < cols.length; i++) {
      const col = cols[i]!
      if (col.customRender || col.customCell) return true
    }
    return false
  })

  // 同步清缓存：窗口 watchEffect 可能与数据替换在同一 flush 中先行读取，异步清理会命中旧结果
  watch(
    [flattenData, () => allColumns?.value, () => contextCustomCell?.value],
    () => {
      cache.clear()
    },
    { flush: 'sync' },
  )

  /** 取某行在所有列中的最大 rowSpan（0 表示被覆盖，不产生新合并锚点） */
  function getMaxRowSpan(rowIndex: number): number {
    const row = flattenData.value[rowIndex]
    if (!row || row.isExpandRow) return 1
    const cached = cache.get(rowIndex)
    if (cached && cached.record === row.record) return cached.maxRowSpan

    const cols = allColumns?.value
    let maxRowSpan = 1
    if (cols?.length) {
      // 一次性 effect 隔离依赖：避免探测调用用户回调时将其读取的响应式状态订阅到窗口 watchEffect。
      // Vue 3.5 的 effect 创建即执行一次，随后立即 stop 清理其收集的依赖。
      const runner = effect(() => {
        let max = 1
        for (let i = 0; i < cols.length; i++) {
          const column = cols[i]!
          const customCell = column.customCell || contextCustomCell?.value
          const customRender = column.customRender
          if (!customCell && !customRender) continue

          let rowSpan: number = 1
          if (customCell) {
            const cellProps = customCell({ record: row.record, rowIndex: row.rowIndex, column })
            if (cellProps && typeof cellProps === 'object' && 'rowSpan' in cellProps) {
              rowSpan = (cellProps as { rowSpan?: number }).rowSpan ?? 1
            }
          }
          if (customRender) {
            const value = getPathValue(row.record, column.dataIndex!)
            const rendered = customRender({
              text: value,
              value,
              record: row.record,
              index: row.rowIndex,
              startEdit: noopFalse,
              stopEdit: noopFalse,
              saveEdit: noopAsync,
              isEditing: false,
              saving: false,
              column: (column.originColumn as FinallyColumnType) || column,
            })
            if (rendered && isObject(rendered) && !isArray(rendered) && !isVNode(rendered)) {
              const props = (rendered as { props?: { rowSpan?: number } }).props
              if (props && props.rowSpan !== undefined) rowSpan = props.rowSpan
            }
          }
          if (rowSpan > max) max = rowSpan
        }
        maxRowSpan = max
      })
      runner.effect.stop()
    }
    cache.set(rowIndex, { record: row.record, maxRowSpan })
    return maxRowSpan
  }

  /**
   * 反向探测 rawStartIndex 之前、rowSpan 覆盖到 coverIndex（视口首行）的锚点行，
   * 返回需要纳入渲染窗口的最小起始索引。maxLookBack 限制极端配置下的探测成本。
   */
  function findMergeAnchoredStart(
    rawStartIndex: number,
    maxLookBack: number,
    coverIndex = rawStartIndex,
  ): number {
    const len = flattenData.value.length
    if (rawStartIndex <= 0 || len === 0 || maxLookBack <= 0) return rawStartIndex
    // 覆盖判定只需针对视口首行；但需向前多探 maxLookBack 以捕获更早的跨视口锚点
    const probeFrom = Math.max(0, Math.min(rawStartIndex, coverIndex) - maxLookBack)
    let anchoredStart = rawStartIndex
    for (let i = rawStartIndex - 1; i >= probeFrom; i--) {
      const span = getMaxRowSpan(i)
      if (span > 1 && i + span - 1 >= coverIndex) {
        anchoredStart = i
      }
    }
    return anchoredStart
  }

  return { hasMergeCandidate, findMergeAnchoredStart, clear: () => cache.clear() }
}
