/*
 * 汇总域：summary 来源优先级、声明式总结栏与冲突告警。
 */
import type { Ref } from 'vue'
import type { TableSummaryConfig } from '../../components/interface'

import { computed, h, watchEffect } from 'vue'
import SummaryDeclarative from '../../components/Summary/Declarative'
import {
  collectColumnSummary,
  hasColumnSummary,
  normalizeSummaryRows,
  pickSummarySource,
} from '../../utils/resolveSummary'
import devWarning from '../../utils/devWarning'

export interface UseTableSummaryOptions {
  props: any
  slots: any
  allColumns: Ref<any[]>
}

export const useTableSummary = (options: UseTableSummaryOptions) => {
  const { props, slots, allColumns } = options

  const summarySource = computed(() =>
    pickSummarySource(!!slots.summary, !!props.summary, hasColumnSummary(allColumns.value)),
  )

  const summaryRows = computed<TableSummaryConfig[]>(() => {
    if (summarySource.value === 'prop') return normalizeSummaryRows(props.summary)
    if (summarySource.value === 'column') {
      const { cells, skipped } = collectColumnSummary(allColumns.value)
      devWarning(
        !skipped.length,
        'ProTable',
        `列级 summary 中序号 ${skipped.join(', ')} 的列被前序 colSpan 覆盖，其配置已忽略。`,
      )
      return cells.length ? [{ cells }] : []
    }
    return []
  })

  const mergedSummarySlot = computed(() => {
    if (summarySource.value === 'slot') return slots.summary
    if (!summaryRows.value.length) return undefined
    return () => h(SummaryDeclarative, { rows: summaryRows.value })
  })

  // 低优先级配置被忽略时显式告警，避免静默丢弃难以排查
  watchEffect(() => {
    const src = summarySource.value
    const hasProp = !!props.summary
    const hasCol = hasColumnSummary(allColumns.value)
    if (src === 'slot') {
      devWarning(
        !hasProp,
        'ProTable',
        '#summary 插槽已生效，表格级 summary prop 被忽略。三者只能用一个。',
      )
      devWarning(
        !hasCol,
        'ProTable',
        '#summary 插槽已生效，列级 column.summary 被忽略。三者只能用一个。',
      )
    } else if (src === 'prop') {
      devWarning(
        !hasCol,
        'ProTable',
        '表格级 summary prop 已生效，列级 column.summary 被忽略。三者只能用一个。',
      )
    }
  })

  return { summarySource, summaryRows, mergedSummarySlot }
}
