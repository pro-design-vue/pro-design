/**
 * 横向虚拟滚动 + colSpan 合并：锚点列滚出可视区时，合并单元格应完整渲染。
 */
import assert from 'node:assert/strict'
import { before, describe, it } from 'node:test'

import { installPerfEnv, flushFrames } from './perf/perf-env'

installPerfEnv()

let vue: any
let useColumns: any
let useCal: any
let useData: any
let useCellProps: any

const settle = async () => {
  for (let i = 0; i < 4; i++) {
    await vue.nextTick()
    flushFrames(2)
  }
  await vue.nextTick()
}

function withSetup<T>(composable: () => T) {
  let result!: T
  const root = document.createElement('div')
  const app = vue.createApp(
    vue.defineComponent({
      setup() {
        result = composable()
        return () => null
      },
    }),
  )
  app.config.warnHandler = () => {}
  app.mount(root)
  return {
    result,
    unmount() {
      app.unmount()
      root.remove()
    },
  }
}

const COL_COUNT = 30
const COL_WIDTH = 100
const BODY_WIDTH = 400

/** blocks: Array<[anchorColIndex, span]>，同组行第 0 行出锚点，其余行返回 0 */
const makeColumns = (blocks: [number, number][]) =>
  Array.from({ length: COL_COUNT }, (_, i) => {
    const block = blocks.find(([start, span]) => i >= start && i < start + span)
    if (!block) return { key: `c${i}`, dataIndex: `c${i}`, width: COL_WIDTH }
    const [anchor, span] = block
    return {
      key: `c${i}`,
      dataIndex: `c${i}`,
      width: COL_WIDTH,
      customRender: ({ index }: any) => ({
        props: { colSpan: index === 0 && i === anchor ? span : 0 },
      }),
    }
  })

const makeFlat = (count: number) =>
  Array.from({ length: count }, (_, i) => ({
    rowKey: i + 1,
    record: { id: i + 1 },
    indent: 0,
    rowIndex: i,
    pos: `0-${i}`,
    level: 0,
    flattenIndex: i,
  }))

function setupHorizontal(rawColumns: any[], rowCount: number, scrollLeftVal = 600) {
  const flatten = vue.shallowRef(makeFlat(rowCount))
  const scrollLeft = vue.ref(scrollLeftVal)
  const bodyWidth = vue.ref(BODY_WIDTH)
  const bodyScrollWidth = vue.ref(COL_COUNT * COL_WIDTH)
  const scrollHeight = vue.ref(400)
  const scrollTop = vue.ref(0)
  const virtual = vue.ref(false)
  const xVirtual = vue.ref(true)
  const keyEntities = vue.shallowRef({})
  const tableProps = { prefixCls: 'pro-table' } as any

  const columns = useColumns({
    props: tableProps,
    rawColumns: vue.shallowRef(rawColumns),
    bodyScrollWidth,
    baseHeight: vue.ref(39),
    measureWidthRef: vue.shallowRef({}),
    expandable: vue.ref(false),
    expandType: vue.ref('row'),
    scrollLeft,
    bodyWidth,
    xVirtual,
    draggingColumnKey: vue.ref(''),
  })
  const cal = useCal(tableProps, flatten, scrollHeight, scrollTop, virtual, keyEntities, undefined)
  const rowData = useData(
    tableProps,
    cal.rowPosition,
    flatten,
    cal.startIndex,
    cal.endIndex,
    vue.ref(null),
    vue.ref(false),
    () => undefined,
  )
  const cellProps = useCellProps({
    leftColumns: columns.leftColumns,
    rightColumns: columns.rightColumns,
    visibleCenterColumns: columns.visibleCenterColumns,
    allColumns: columns.allColumns,
    data: rowData.data,
    mergedRowHeights: cal.mergedRowHeights,
    startIndex: cal.startIndex,
    bodyWidth,
    leftWidth: columns.leftWidth,
    centerWidth: columns.centerWidth,
    getColumnPosition: columns.getColumnPosition,
    getRowHeight: cal.getRowHeight,
    customCell: vue.ref(undefined),
    startEdit: () => false,
    stopEdit: () => false,
    saveEdit: async () => [undefined, []],
    isEditing: () => false,
  })
  return { columns, cellProps, rowData, scrollLeft }
}

before(async () => {
  vue = await import('vue')
  useColumns = (await import('../src/hooks/useColumns')).default
  useCal = (await import('../src/hooks/useCal')).default
  useData = (await import('../src/hooks/useData')).default
  useCellProps = (await import('../src/hooks/useCellProps')).default
})

describe('横向虚拟滚动 + colSpan 合并', () => {
  it('单个 colSpan 合并块锚点滚出左侧时，锚点单元格应被渲染', async () => {
    // 锚点 c5 colSpan=7 覆盖 5..11；滚到 scrollLeft=800（视图约 7..13），锚点已滚出
    const h = withSetup(() => setupHorizontal(makeColumns([[5, 7]]), 4))
    await settle()
    h.result.scrollLeft.value = 800
    await settle()
    const rowCols = h.result.cellProps.centerRowColumnsMap.value.get(1)!
    const anchor = h.result.cellProps.getCellProps(1, 'c5')
    assert.ok(
      rowCols.some((c: any) => c.columnKey === 'c5'),
      '锚点列 c5 应在行渲染列中',
    )
    assert.equal(anchor?.props?.colSpan, 7)
    assert.equal(anchor?.props?.style?.width, '700px')
    h.unmount()
  })

  it('超长 colSpan 锚点远在左侧时（回溯跨多列），锚点仍应被渲染', async () => {
    // 锚点 c2 colSpan=16 覆盖 2..17；滚到 scrollLeft=1000（视图约 9..15），锚点很远
    const h = withSetup(() => setupHorizontal(makeColumns([[2, 16]]), 4))
    await settle()
    h.result.scrollLeft.value = 1000
    await settle()
    const rowCols = h.result.cellProps.centerRowColumnsMap.value.get(1)!
    const anchor = h.result.cellProps.getCellProps(1, 'c2')
    assert.ok(
      rowCols.some((c: any) => c.columnKey === 'c2'),
      '锚点列 c2 应在行渲染列中',
    )
    assert.equal(anchor?.props?.colSpan, 16)
    assert.equal(anchor?.props?.style?.width, '1600px')
    h.unmount()
  })

  it('可视区内同时存在多个 colSpan 合并块时，全部锚点正确', async () => {
    // c3 colSpan=4 (3..6), c8 colSpan=6 (8..13)；滚到 scrollLeft=400（视图约 3..9）
    const h = withSetup(() =>
      setupHorizontal(
        makeColumns([
          [3, 4],
          [8, 6],
        ]),
        4,
      ),
    )
    await settle()
    h.result.scrollLeft.value = 650
    await settle()
    const rowCols = h.result.cellProps.centerRowColumnsMap.value
      .get(1)!
      .map((c: any) => c.columnKey)
    const a1 = h.result.cellProps.getCellProps(1, 'c3')
    const a2 = h.result.cellProps.getCellProps(1, 'c8')
    assert.ok(rowCols.includes('c3'))
    assert.ok(rowCols.includes('c8'))
    assert.equal(a1?.props?.colSpan, 4)
    assert.equal(a2?.props?.colSpan, 6)
    h.unmount()
  })

  it('锚点列就是第 0 列时，滚出左边界仍应补回锚点', async () => {
    // 锚点 c0 colSpan=10 覆盖 0..9；滚到 scrollLeft=600（视图约 5..11）
    const h = withSetup(() => setupHorizontal(makeColumns([[0, 10]]), 4, 0))
    await settle()
    h.result.scrollLeft.value = 600
    await settle()
    const rowCols = h.result.cellProps.centerRowColumnsMap.value
      .get(1)!
      .map((c: any) => c.columnKey)
    const anchor = h.result.cellProps.getCellProps(1, 'c0')
    assert.ok(rowCols.includes('c0'), '第 0 列锚点应被补回')
    assert.equal(anchor?.props?.colSpan, 10)
    h.unmount()
  })

  it('被覆盖列返回 colSpan:0 时 display:none，锚点宽度累加覆盖全部跨列', async () => {
    // 锚点 c5 colSpan=4 覆盖 5..8；滚到 scrollLeft=600（视图约 5..11），锚点在视口内
    const h = withSetup(() => setupHorizontal(makeColumns([[5, 4]]), 4, 0))
    await settle()
    h.result.scrollLeft.value = 600
    await settle()
    const anchor = h.result.cellProps.getCellProps(1, 'c5')
    const covered = h.result.cellProps.getCellProps(1, 'c7')
    assert.equal(anchor?.props?.colSpan, 4)
    assert.equal(anchor?.props?.style?.width, '400px')
    assert.equal(covered?.props?.colSpan, 0)
    assert.equal(covered?.props?.style?.display, 'none')
    h.unmount()
  })

  it('不同行有不同合并块时，逐行补回各自锚点', async () => {
    // 偶数行锚点 c3 colSpan=4 (3..6)，奇数行锚点 c8 colSpan=4 (8..11)
    // 滚到 scrollLeft=450（视图约 3..9）：偶数行需补回 c3？c3 在视口内；奇数行需补回 c8？也在视口内
    // 再滚到 scrollLeft=700（视图约 6..12）：偶数行 c3 滚出但覆盖到 6，奇数行 c8 在视口内
    const rawCols = Array.from({ length: COL_COUNT }, (_, i) => ({
      key: `c${i}`,
      dataIndex: `c${i}`,
      width: COL_WIDTH,
      customRender: ({ index }: any) => {
        const isEven = index % 2 === 0
        const anchor = isEven ? 3 : 8
        const span = 4
        if (i >= anchor && i < anchor + span) {
          return { props: { colSpan: i === anchor ? span : 0 } }
        }
        return undefined
      },
    }))
    const h = withSetup(() => setupHorizontal(rawCols, 4))
    await settle()
    h.result.scrollLeft.value = 700
    await settle()
    const evenCols = h.result.cellProps.centerRowColumnsMap.value.get(1)!
    const oddCols = h.result.cellProps.centerRowColumnsMap.value.get(2)!
    assert.ok(
      evenCols.some((c: any) => c.columnKey === 'c3'),
      '偶数行应补回 c3',
    )
    assert.equal(h.result.cellProps.getCellProps(1, 'c3')?.props?.colSpan, 4)
    assert.equal(h.result.cellProps.getCellProps(2, 'c8')?.props?.colSpan, 4)
    assert.ok(oddCols.length > 0)
    h.unmount()
  })

  it('回溯遇左固定列即停止，不跨固定列分区合并', async () => {
    // c0 为左固定列 colSpan=3 覆盖 0..2；中间列视图滚到 5..11 时不应错误跨区补 c0
    const rawCols = Array.from({ length: COL_COUNT }, (_, i) => ({
      key: `c${i}`,
      dataIndex: `c${i}`,
      width: COL_WIDTH,
      ...(i === 0 ? { fixed: 'left' } : {}),
      customRender: ({ index }: any) => {
        if (i === 0) return { props: { colSpan: index === 0 ? 3 : 0 } }
        if (i === 1 || i === 2) return { props: { colSpan: 0 } }
        return undefined
      },
    }))
    const h = withSetup(() => setupHorizontal(rawCols, 4))
    await settle()
    h.result.scrollLeft.value = 600
    await settle()
    const centerCols = h.result.cellProps.centerRowColumnsMap.value
      .get(1)!
      .map((c: any) => c.columnKey)
    assert.ok(!centerCols.includes('c0'), '左固定列 c0 不应被并入中间区行渲染列')
    assert.equal(h.result.cellProps.getCellProps(1, 'c0')?.props?.colSpan, 3)
    h.unmount()
  })
})
