import { computed, defineComponent } from 'vue'
import { useInjectTable } from '../context/TableContext'
import SummaryRow from './Row.vue'
import SummaryCell from './Cell.vue'
import { renderSummaryCellContent, resolveCellIndex } from '../../utils/resolveSummary'
import devWarning from '../../utils/devWarning'

import type { PropType } from 'vue'
import type { SummaryCtx, TableSummaryConfig } from '../interface'

export default defineComponent({
  name: 'ProTableSummaryDeclarative',
  props: {
    rows: { type: Array as PropType<TableSummaryConfig[]>, required: true },
  },
  setup(props) {
    const tableContext = useInjectTable()

    const resolvedRows = computed(() => {
      const columns = tableContext.allColumns.value
      if (!Array.isArray(props.rows)) {
        devWarning(false, 'ProTable', '总结栏 rows 必须为数组，已忽略。')
        return []
      }
      return props.rows.map((row, ri) => {
        if (!row || !Array.isArray(row.cells)) {
          devWarning(false, 'ProTable', `总结栏第 ${ri + 1} 行 cells 必须为数组，已忽略。`)
          return { key: ri, cells: [] }
        }
        return {
          key: row.key ?? ri,
          cells: row.cells
            .map((cfg, ci) => {
              const index = resolveCellIndex(cfg, columns)
              devWarning(
                index >= 0 || columns.length === 0,
                'ProTable',
                `总结栏第 ${ri + 1} 行第 ${ci + 1} 格定位不到列，已忽略。请改用 columnKey 或 dataIndex 定位。`,
              )
              return { cfg, index, key: ci }
            })
            .filter((c) => c.index >= 0),
        }
      })
    })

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
                  {{ default: (ctx: SummaryCtx) => renderSummaryCellContent(cell.cfg, ctx) }}
                </SummaryCell>
              )),
          }}
        </SummaryRow>
      ))
  },
})
