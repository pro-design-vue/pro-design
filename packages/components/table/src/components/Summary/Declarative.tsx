import { computed, defineComponent } from 'vue'
import { useInjectTable } from '../context/TableContext'
import SummaryRow from './Row.vue'
import SummaryCell from './Cell.vue'
import {
  aggregate,
  formatSummaryValue,
  getRecordValue,
  resolveCellIndex,
} from '../../utils/resolveSummary'
import devWarning from '../../utils/devWarning'

import type { PropType } from 'vue'
import type {
  SummaryContent,
  SummaryCtx,
  TableSummaryCellConfig,
  TableSummaryConfig,
} from '../interface'

export default defineComponent({
  name: 'ProTableSummaryDeclarative',
  props: {
    rows: { type: Array as PropType<TableSummaryConfig[]>, required: true },
  },
  setup(props) {
    const tableContext = useInjectTable()

    const resolvedRows = computed(() =>
      props.rows.map((row, ri) => ({
        key: row.key ?? ri,
        cells: row.cells
          .map((cfg, ci) => {
            const index = resolveCellIndex(cfg, tableContext.allColumns.value)
            devWarning(
              index >= 0,
              'ProTable',
              `总结栏第 ${ri + 1} 行第 ${ci + 1} 格定位不到列，已忽略。请改用 columnKey 或 dataIndex 定位。`,
            )
            return { cfg, index, key: ci }
          })
          .filter((c) => c.index >= 0),
      })),
    )

    const renderContent = (cfg: TableSummaryCellConfig, ctx: SummaryCtx): SummaryContent => {
      if (cfg.render) return cfg.render(ctx)
      if (cfg.value) return formatSummaryValue(cfg.value(ctx), cfg)
      const dataIndex = ctx.column?.dataIndex
      if (dataIndex !== undefined) {
        const method = cfg.method ?? 'sum'
        // sum 已由 Cell 算好，直接复用，避免重复遍历
        const total =
          method === 'sum'
            ? ctx.total
            : aggregate(
                method,
                ctx.data.map((r) => getRecordValue(r, dataIndex)),
              )
        return formatSummaryValue(total, cfg)
      }
      return cfg.text ?? ''
    }

    return () =>
      resolvedRows.value.map((row) => (
        <SummaryRow key={row.key}>
          {{
            default: () =>
              row.cells.map((cell) => (
                <SummaryCell
                  key={cell.key}
                  index={cell.index}
                  colSpan={cell.cfg.colSpan}
                  align={cell.cfg.align}
                >
                  {{ default: (ctx: SummaryCtx) => renderContent(cell.cfg, ctx) }}
                </SummaryCell>
              )),
          }}
        </SummaryRow>
      ))
  },
})
