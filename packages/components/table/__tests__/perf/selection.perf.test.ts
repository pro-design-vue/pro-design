/**
 * 选择与提示栏性能基准。
 *
 * 覆盖大数据量前端分页下的高频操作（含 Vue 微任务中的 watch 重算）：
 * 1. 门面 useProTableSelection 在 50k 行数据源下全选 1k 行 / 清空
 * 2. useFlattenRecords 在 1k 行分页下 getCheckboxProps 响应式切换的重算成本
 */
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { computed, nextTick, ref } from 'vue'

import { installPerfEnv } from './perf-env'
import { fmtMs } from './bench'
import { useProTableSelection } from '../../src/hooks/pro/useProTableSelection'
import useFlattenRecords from '../../src/hooks/useFlattenRecords'

installPerfEnv()

const TOTAL_ROWS = 50_000
const PAGE_SIZE = 1_000

async function measure(label: string, fn: () => void | Promise<void>, runs = 5) {
  for (let i = 0; i < 2; i++) await fn()
  const samples: number[] = []
  for (let i = 0; i < runs; i++) {
    const start = performance.now()
    await fn()
    samples.push(performance.now() - start)
  }
  samples.sort((a, b) => a - b)
  const avg = samples.reduce((sum, ms) => sum + ms, 0) / samples.length
  const min = samples[0]!
  const max = samples[samples.length - 1]!
  console.log(
    `[selection-perf] ${label}: avg ${fmtMs(avg)} / min ${fmtMs(min)} / max ${fmtMs(max)}`,
  )
  return { avg, min, max }
}

describe('选择与提示栏性能', () => {
  it('50k 行数据源下 1k 行前端分页全选 / 清空', async () => {
    const rows = Array.from({ length: TOTAL_ROWS }, (_, i) => ({ id: i, name: `row-${i}` }))
    const dataSource = ref(rows)
    const props = {
      rowSelection: {},
      'onUpdate:selectedRowKeys': () => {},
    } as any
    const { setSelectedRowKeys, onCleanSelected, selectedRows, mergeShowAlert } =
      useProTableSelection({
        props,
        dataSource,
        getRowKey: computed(() => (row: any) => row.id),
      })
    await nextTick()
    const pageKeys = rows.slice(0, PAGE_SIZE).map((r) => r.id)

    const selectAll = await measure('50k 行数据源全选 1k 行', async () => {
      setSelectedRowKeys(pageKeys)
      await nextTick()
      assert.equal(selectedRows.value?.length, PAGE_SIZE)
    })
    assert.equal(mergeShowAlert.value, true)
    assert.ok(selectAll.min < 100, `全选最快一轮 ${fmtMs(selectAll.min)} 超出 100ms`)

    const clear = await measure('50k 行数据源清空 1k 行', async () => {
      onCleanSelected()
      await nextTick()
    })
    assert.equal(selectedRows.value?.length, 0)
    assert.ok(clear.min < 100, `清空最快一轮 ${fmtMs(clear.min)} 超出 100ms`)
  })

  it('1k 行分页下 getCheckboxProps 响应式切换', async () => {
    const pageData = ref(Array.from({ length: PAGE_SIZE }, (_, i) => ({ id: i, name: `row-${i}` })))
    const mergedRowSelection = ref<any>({
      getCheckboxProps: (record: any) => ({ disabled: record.id % 10 === 0 }),
    })
    const { checkboxPropsMap, pageDataEnableRowKeys } = useFlattenRecords(
      pageData,
      ref('children'),
      ref(new Set()),
      ref((row: any) => row.id),
      ref('nest'),
      mergedRowSelection,
    )
    assert.equal(checkboxPropsMap.value.get(0)?.disabled, true)
    assert.equal(pageDataEnableRowKeys.value.length, PAGE_SIZE - PAGE_SIZE / 10)

    let disabled = true
    const r = await measure('1k 行分页 getCheckboxProps 切换', async () => {
      disabled = !disabled
      mergedRowSelection.value = {
        getCheckboxProps: disabled
          ? (record: any) => ({ disabled: record.id % 10 === 0 })
          : () => ({}),
      }
      await nextTick()
      assert.equal(checkboxPropsMap.value.size, PAGE_SIZE)
      assert.equal(!!checkboxPropsMap.value.get(0)?.disabled, disabled)
    })
    assert.ok(r.min < 100, `getCheckboxProps 切换最快一轮 ${fmtMs(r.min)} 超出 100ms`)
  })
})
