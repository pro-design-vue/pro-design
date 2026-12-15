import assert from 'node:assert/strict'
import test from 'node:test'

import {
  toFiniteNumber,
  aggregate,
  formatSummaryValue,
  getRecordValue,
  pickSummarySource,
  normalizeSummaryRows,
  resolveCellIndex,
  collectColumnSummary,
  hasColumnSummary,
  renderSummaryCellContent,
} from '../src/utils/resolveSummary'

test('合法数值与数字字符串被接受', () => {
  assert.equal(toFiniteNumber(12), 12)
  assert.equal(toFiniteNumber('12.5'), 12.5)
  assert.equal(toFiniteNumber(0), 0)
  assert.equal(toFiniteNumber(-3), -3)
})

test('空值与非数值被拒绝而非当作 0', () => {
  for (const v of [null, undefined, '', '  ', 'abc', true, false, {}, [], NaN, Infinity]) {
    assert.equal(toFiniteNumber(v), undefined, `应拒绝 ${JSON.stringify(v)}`)
  }
})

test('sum 跳过非数值且不中断后续累加', () => {
  assert.equal(aggregate('sum', [10, 'abc', 20, null, 30]), 60)
})

test('sum 接受数字字符串', () => {
  assert.equal(aggregate('sum', ['1.5', 2, '2.5']), 6)
})

test('avg 按有效数值个数求均值', () => {
  assert.equal(aggregate('avg', [10, 'abc', 20, null]), 15)
})

test('count 只计有效数值', () => {
  assert.equal(aggregate('count', [10, 'abc', 20, null, '30']), 3)
})

test('max 与 min 忽略非数值', () => {
  assert.equal(aggregate('max', [10, 'abc', 99, null, 30]), 99)
  assert.equal(aggregate('min', [10, 'abc', 99, null, 30]), 10)
})

test('无有效数值时各聚合返回 0', () => {
  for (const m of ['sum', 'avg', 'count', 'max', 'min'] as const) {
    assert.equal(aggregate(m, ['abc', null, undefined]), 0)
    assert.equal(aggregate(m, []), 0)
  }
})

test('precision 保留小数位', () => {
  assert.equal(formatSummaryValue(12.3456, { precision: 2 }), '12.35')
  assert.equal(formatSummaryValue(12, { precision: 2 }), '12.00')
})

test('precision 不作用于字符串', () => {
  assert.equal(formatSummaryValue('合计', { precision: 2 }), '合计')
})

test('prefix 与 suffix 拼接', () => {
  assert.equal(formatSummaryValue(12.5, { precision: 1, prefix: '￥', suffix: ' 元' }), '￥12.5 元')
  assert.equal(formatSummaryValue(8, {}), '8')
})

test('按 dataIndex 取值', () => {
  assert.equal(getRecordValue({ age: 18 }, 'age'), 18)
  assert.equal(getRecordValue({ age: 18 }, 'missing'), undefined)
  assert.equal(getRecordValue({ age: 18 }, undefined), undefined)
})

test('按数组路径取值', () => {
  assert.equal(getRecordValue({ user: { age: 18 } }, ['user', 'age']), 18)
  assert.equal(getRecordValue({ user: null }, ['user', 'age']), undefined)
})

const col = (over: Record<string, any> = {}) => ({
  columnKey: 'k',
  columnIndex: 0,
  dataIndex: 'v',
  ...over,
})

test('三入口优先级：插槽 > 表格 prop > 列级', () => {
  assert.equal(pickSummarySource(true, true, true), 'slot')
  assert.equal(pickSummarySource(false, true, true), 'prop')
  assert.equal(pickSummarySource(false, false, true), 'column')
  assert.equal(pickSummarySource(false, false, false), 'none')
})

test('单行可省略数组，数组元素恒为行对象', () => {
  const row = { cells: [{ index: 0, text: '合计' }] }
  assert.deepEqual(normalizeSummaryRows(row), [row])
  assert.deepEqual(normalizeSummaryRows([row, row]), [row, row])
  assert.deepEqual(normalizeSummaryRows(undefined), [])
})

test('定位优先级 columnKey > dataIndex > index', () => {
  const columns = [
    col({ columnKey: 'name', dataIndex: 'name', columnIndex: 0 }),
    col({ columnKey: 'age', dataIndex: 'age', columnIndex: 1 }),
  ] as any
  assert.equal(resolveCellIndex({ columnKey: 'age', dataIndex: 'name', index: 0 }, columns), 1)
  assert.equal(resolveCellIndex({ dataIndex: 'age', index: 0 }, columns), 1)
  assert.equal(resolveCellIndex({ index: 0 }, columns), 0)
})

test('定位不到、三者皆缺、index 越界均返回 -1', () => {
  const columns = [col({ columnKey: 'name', dataIndex: 'name' })] as any
  assert.equal(resolveCellIndex({ columnKey: 'missing' }, columns), -1)
  assert.equal(resolveCellIndex({ dataIndex: 'missing' }, columns), -1)
  assert.equal(resolveCellIndex({ text: '合计' }, columns), -1)
  assert.equal(resolveCellIndex({ index: 1 }, columns), -1)
  assert.equal(resolveCellIndex({ index: 99 }, columns), -1)
  assert.equal(resolveCellIndex({ index: -1 }, columns), -1)
})

test('dataIndex 数组路径可定位', () => {
  const columns = [col({ columnKey: 'a', dataIndex: ['user', 'age'] })] as any
  assert.equal(resolveCellIndex({ dataIndex: ['user', 'age'] }, columns), 0)
})

test('列级 summary:true 展开为默认 sum', () => {
  const { cells, skipped } = collectColumnSummary([
    { columnIndex: 0, summary: { text: '合计' } },
    { columnIndex: 1, summary: true },
  ])
  assert.equal(skipped.length, 0)
  assert.deepEqual(cells[0], { text: '合计', index: 0, colSpan: 1 })
  assert.deepEqual(cells[1], { index: 1, colSpan: 1 })
})

test('列级未配置或 false 的列被忽略', () => {
  assert.equal(hasColumnSummary([{ columnIndex: 0 }, { columnIndex: 1, summary: false }]), false)
  assert.equal(hasColumnSummary([{ columnIndex: 0, summary: true }]), true)
  assert.equal(
    collectColumnSummary([{ columnIndex: 0 }, { columnIndex: 1, summary: false }]).cells.length,
    0,
  )
})

test('被前序 colSpan 覆盖的列配置被剔除', () => {
  const { cells, skipped } = collectColumnSummary([
    { columnIndex: 0, summary: { text: '合计', colSpan: 2 } },
    { columnIndex: 1, summary: true },
    { columnIndex: 2, summary: true },
  ])
  assert.deepEqual(skipped, [1])
  assert.deepEqual(
    cells.map((c) => c.index),
    [0, 2],
  )
})

test('列级按 columnIndex 升序处理，与传入顺序无关', () => {
  const { cells } = collectColumnSummary([
    { columnIndex: 2, summary: true },
    { columnIndex: 0, summary: { text: '合计' } },
  ])
  assert.deepEqual(
    cells.map((c) => c.index),
    [0, 2],
  )
})

const baseCtx = (over: Record<string, any> = {}) =>
  ({
    column: { dataIndex: 'age' },
    total: 100,
    data: [{ age: 20 }, { age: 30 }, { age: 50 }],
    ...over,
  }) as any

test('renderSummaryCellContent 显式 text 优先于 method 聚合', () => {
  assert.equal(renderSummaryCellContent({ text: '合计' }, baseCtx()), '合计')
  assert.equal(renderSummaryCellContent({ text: '本页合计' }, baseCtx()), '本页合计')
})

test('renderSummaryCellContent 无 text 时按 method 聚合', () => {
  assert.equal(renderSummaryCellContent({}, baseCtx()), '100')
  assert.equal(renderSummaryCellContent({ method: 'avg' }, baseCtx()), '33.333333333333336')
  assert.equal(renderSummaryCellContent({ method: 'count' }, baseCtx()), '3')
})

test('renderSummaryCellContent value 与 render 优先级高于 text', () => {
  assert.equal(renderSummaryCellContent({ text: '忽略', value: () => 123 }, baseCtx()), '123')
  assert.equal(
    renderSummaryCellContent({ text: '忽略', render: () => '自定义' }, baseCtx()),
    '自定义',
  )
})

test('renderSummaryCellContent 无 dataIndex 且无 text 时返回空字符串', () => {
  assert.equal(renderSummaryCellContent({}, baseCtx({ column: {} })), '')
})

test('renderSummaryCellContent 支持 precision / prefix / suffix', () => {
  assert.equal(
    renderSummaryCellContent(
      { method: 'avg', precision: 2, prefix: '￥', suffix: ' 元' },
      baseCtx(),
    ),
    '￥33.33 元',
  )
})
