/**
 * 虚拟滚动下的合并单元格锚点回补：
 * - 普通表格（无自定义渲染列）完全零侵入；
 * - 合并起始行滚出视口但 rowSpan 仍覆盖视口时，起始行被补回渲染窗口；
 * - 探测结果按行缓存，且数据/列变化后失效。
 */
import assert from 'node:assert/strict'
import { before, describe, it } from 'node:test'

import { installPerfEnv, flushFrames } from './perf/perf-env'

installPerfEnv()

let vue: any
let useCal: any
let useMergeSpan: any
let useData: any
let useCellProps: any

const settle = async (times = 3) => {
  for (let i = 0; i < times; i++) {
    await vue.nextTick()
    flushFrames(2)
  }
  await vue.nextTick()
}

function withSetup<T>(composable: () => T): { result: T; unmount: () => void } {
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

const props = (extra: Record<string, any> = {}) =>
  ({ prefixCls: 'pro-table', size: undefined, rowHeight: undefined, ...extra }) as any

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

const makeColumns = (customRender?: (arg: any) => any) =>
  vue.shallowRef([
    {
      key: 'category',
      dataIndex: 'category',
      columnKey: 'category',
      columnIndex: 0,
      customRender,
    },
  ])

before(async () => {
  vue = await import('vue')
  useCal = (await import('../src/hooks/useCal')).default
  useMergeSpan = (await import('../src/hooks/useMergeSpan')).default
  useData = (await import('../src/hooks/useData')).default
  useCellProps = (await import('../src/hooks/useCellProps')).default
})

describe('虚拟滚动合并单元格锚点回补', () => {
  it('无自定义渲染列时 hasMergeCandidate 为 false，窗口与原逻辑完全一致', async () => {
    const flatten = vue.shallowRef(makeFlat(1000))
    const scrollHeight = vue.ref(200)
    const scrollTop = vue.ref(0)
    const virtual = vue.ref(true)
    const keyEntities = vue.shallowRef({})
    const allColumns = makeColumns()
    const mergeSpan = useMergeSpan(flatten, allColumns, vue.ref(undefined))
    assert.equal(mergeSpan.hasMergeCandidate.value, false)

    const h = withSetup(() =>
      useCal(
        props({ rowHeight: 50 }),
        flatten,
        scrollHeight,
        scrollTop,
        virtual,
        keyEntities,
        mergeSpan,
      ),
    )
    await settle()
    scrollTop.value = 10_000
    await settle()
    assert.equal(h.result.startIndex.value, 199)
    h.unmount()
  })

  it('合并起始行滚出视口但 rowSpan 仍覆盖视口时，起始行被补回窗口', async () => {
    const GROUP_SIZE = 10
    const flatten = vue.shallowRef(makeFlat(500))
    const scrollHeight = vue.ref(200) // 行高 50 => 视口 4 行
    const scrollTop = vue.ref(0)
    const virtual = vue.ref(true)
    const keyEntities = vue.shallowRef({})
    const allColumns = makeColumns(({ index }) =>
      index % GROUP_SIZE === 0 ? { props: { rowSpan: GROUP_SIZE } } : { props: { rowSpan: 0 } },
    )
    const mergeSpan = useMergeSpan(flatten, allColumns, vue.ref(undefined))
    assert.equal(mergeSpan.hasMergeCandidate.value, true)

    const h = withSetup(() =>
      useCal(
        props({ rowHeight: 50 }),
        flatten,
        scrollHeight,
        scrollTop,
        virtual,
        keyEntities,
        mergeSpan,
      ),
    )
    await settle()

    // 滚到第 105 行顶部：原始 startIndex=104，但锚点 100 的 rowSpan=10 覆盖 100..109
    scrollTop.value = 105 * 50
    await settle()
    assert.equal(h.result.startIndex.value, 100)

    // 滚到组边界之后（第 110 行）：锚点切换到 110，不应再回补到 100
    scrollTop.value = 110 * 50
    await settle()
    assert.equal(h.result.startIndex.value, 109)

    h.unmount()
  })

  it('探测结果按行缓存，稳态滚动不重复调用 customRender', async () => {
    const GROUP_SIZE = 20
    const flatten = vue.shallowRef(makeFlat(500))
    const scrollHeight = vue.ref(200)
    const scrollTop = vue.ref(0)
    const virtual = vue.ref(true)
    const keyEntities = vue.shallowRef({})
    let calls = 0
    const allColumns = makeColumns(({ index }) => {
      calls++
      return index % GROUP_SIZE === 0
        ? { props: { rowSpan: GROUP_SIZE } }
        : { props: { rowSpan: 0 } }
    })
    const mergeSpan = useMergeSpan(flatten, allColumns, vue.ref(undefined))
    const h = withSetup(() =>
      useCal(
        props({ rowHeight: 50 }),
        flatten,
        scrollHeight,
        scrollTop,
        virtual,
        keyEntities,
        mergeSpan,
      ),
    )
    await settle()
    // 滚动到 205 行：向前探测，首次调用 customRender 并写入缓存
    scrollTop.value = 205 * 50
    await settle()
    const afterScroll = calls
    assert.ok(afterScroll > 0)

    // 同一探测范围重复求值全部命中缓存：第二次不再调用 customRender
    mergeSpan.findMergeAnchoredStart(205, 500, 206)
    const afterFirstProbe = calls
    mergeSpan.findMergeAnchoredStart(205, 500, 206)
    assert.equal(calls, afterFirstProbe)
    assert.ok(afterFirstProbe >= afterScroll)
    h.unmount()
  })

  it('数据替换同步清空缓存，按新数据重算合并关系', async () => {
    const flatten = vue.shallowRef(makeFlat(100))
    let span = 10
    const allColumns = makeColumns(({ index }) =>
      index % span === 0 ? { props: { rowSpan: span } } : { props: { rowSpan: 0 } },
    )
    const mergeSpan = useMergeSpan(flatten, allColumns, vue.ref(undefined))
    assert.equal(mergeSpan.findMergeAnchoredStart(25, 50), 20)

    span = 5
    flatten.value = makeFlat(100)
    await vue.nextTick()
    assert.equal(mergeSpan.findMergeAnchoredStart(25, 50), 25)
  })

  it('窗口回补使锚点行进入 useData 切片，useCellProps 生成跨视口的 rowSpan 与高度', async () => {
    const GROUP_SIZE = 10
    const ROW_HEIGHT = 50
    const flatten = vue.shallowRef(makeFlat(500))
    const scrollHeight = vue.ref(200)
    const scrollTop = vue.ref(0)
    const virtual = vue.ref(true)
    const keyEntities = vue.shallowRef({})
    const allColumns = vue.shallowRef([
      {
        key: 'category',
        dataIndex: 'category',
        columnKey: 'category',
        columnIndex: 0,
        left: 0,
        customRender: ({ index }: any) =>
          index % GROUP_SIZE === 0 ? { props: { rowSpan: GROUP_SIZE } } : { props: { rowSpan: 0 } },
      },
    ])
    const mergeSpan = useMergeSpan(flatten, allColumns, vue.ref(undefined))
    const tableProps = props({ rowHeight: ROW_HEIGHT })
    const h = withSetup(() => {
      const cal = useCal(
        tableProps,
        flatten,
        scrollHeight,
        scrollTop,
        virtual,
        keyEntities,
        mergeSpan,
      )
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
        leftColumns: allColumns,
        rightColumns: vue.shallowRef([]),
        visibleCenterColumns: vue.shallowRef([]),
        allColumns,
        data: rowData.data,
        mergedRowHeights: cal.mergedRowHeights,
        startIndex: cal.startIndex,
        bodyWidth: vue.ref(600),
        leftWidth: vue.ref(0),
        centerWidth: vue.ref(600),
        getColumnPosition: () => ({ width: 120, left: 0, minWidth: 120, maxWidth: 120 }),
        getRowHeight: cal.getRowHeight,
        customCell: vue.ref(undefined),
        startEdit: () => false,
        stopEdit: () => false,
        saveEdit: async () => [undefined, []],
        isEditing: () => false,
      })
      return { cal, rowData, cellProps }
    })
    await settle()

    // 滚到第 105 行：锚点 100（rowKey=101）已滚出视口但需被补回
    scrollTop.value = 105 * ROW_HEIGHT
    await settle()
    const keys = h.result.rowData.data.value.map((r: any) => r.rowKey)
    assert.ok(keys.includes(101), '锚点行 rowKey=101 应在渲染切片中')

    const anchorCell = h.result.cellProps.getCellProps(101, 'category')
    assert.equal(anchorCell?.props?.rowSpan, GROUP_SIZE)
    assert.equal(anchorCell?.props?.style?.height, `${GROUP_SIZE * ROW_HEIGHT - 1}px`)
    h.unmount()
  })

  it('多列不同合并粒度时取最大 rowSpan 决定回补起点', async () => {
    // 列 A 每 6 行合并、列 B 每 15 行合并；行 30 处两者共同锚点，rowSpan=15 覆盖 30..44
    const flatten = vue.shallowRef(makeFlat(200))
    const scrollHeight = vue.ref(200)
    const scrollTop = vue.ref(0)
    const virtual = vue.ref(true)
    const keyEntities = vue.shallowRef({})
    const allColumns = vue.shallowRef([
      {
        key: 'a',
        dataIndex: 'a',
        columnKey: 'a',
        columnIndex: 0,
        left: 0,
        customRender: ({ index }: any) => ({
          props: { rowSpan: index % 6 === 0 ? 6 : 0 },
        }),
      },
      {
        key: 'b',
        dataIndex: 'b',
        columnKey: 'b',
        columnIndex: 1,
        left: 120,
        customRender: ({ index }: any) => ({
          props: { rowSpan: index % 15 === 0 ? 15 : 0 },
        }),
      },
    ])
    const mergeSpan = useMergeSpan(flatten, allColumns, vue.ref(undefined))
    const h = withSetup(() =>
      useCal(
        props({ rowHeight: 50 }),
        flatten,
        scrollHeight,
        scrollTop,
        virtual,
        keyEntities,
        mergeSpan,
      ),
    )
    await settle()
    // 滚到第 40 行：原始 startIndex=39，锚点 30 的 rowSpan=15 覆盖到 44 → 应回补到 30
    scrollTop.value = 40 * 50
    await settle()
    assert.equal(h.result.startIndex.value, 30)
    h.unmount()
  })

  it('customCell 形式与表格级 customCell 均参与 rowSpan 探测（列级优先）', async () => {
    const flatten = vue.shallowRef(makeFlat(100))
    const scrollHeight = vue.ref(200)
    const scrollTop = vue.ref(0)
    const virtual = vue.ref(true)
    const keyEntities = vue.shallowRef({})
    // 列 a 有列级 customCell（每 8 行合并），列 b 无列级、走表格级（每 10 行合并）
    const allColumns = vue.shallowRef([
      {
        key: 'a',
        dataIndex: 'a',
        columnKey: 'a',
        columnIndex: 0,
        left: 0,
        customCell: ({ rowIndex }: any) => ({
          rowSpan: rowIndex % 8 === 0 ? 8 : 0,
        }),
      },
      { key: 'b', dataIndex: 'b', columnKey: 'b', columnIndex: 1, left: 120 },
    ])
    const contextCustomCell = vue.ref(({ rowIndex }: any) => ({
      rowSpan: rowIndex % 10 === 0 ? 10 : 0,
    }))
    const mergeSpan = useMergeSpan(flatten, allColumns, contextCustomCell)
    const h = withSetup(() =>
      useCal(
        props({ rowHeight: 50 }),
        flatten,
        scrollHeight,
        scrollTop,
        virtual,
        keyEntities,
        mergeSpan,
      ),
    )
    await settle()
    // 滚到第 24 行：表格级每 10 行合并，锚点 20(rowSpan=10) 覆盖 20..29 → 回补到 20
    scrollTop.value = 24 * 50
    await settle()
    assert.equal(h.result.startIndex.value, 20)
    h.unmount()
  })

  it('customRender 读取响应式状态不会订阅到窗口 watchEffect', async () => {
    const flatten = vue.shallowRef(makeFlat(100))
    const scrollHeight = vue.ref(200)
    const scrollTop = vue.ref(0)
    const virtual = vue.ref(true)
    const keyEntities = vue.shallowRef({})
    const flag = vue.ref(false)
    let calRuns = 0
    const allColumns = vue.shallowRef([
      {
        key: 'a',
        dataIndex: 'a',
        columnKey: 'a',
        columnIndex: 0,
        left: 0,
        // 读取 flag，但不影响 rowSpan
        customRender: ({ index }: any) =>
          flag.value ? { props: { rowSpan: index % 5 === 0 ? 5 : 0 } } : { props: { rowSpan: 1 } },
      },
    ])
    const mergeSpan = useMergeSpan(flatten, allColumns, vue.ref(undefined))
    const h = withSetup(() => {
      vue.watchEffect(() => {
        calRuns++
        mergeSpan.findMergeAnchoredStart(20, 50, 21)
      })
      return useCal(
        props({ rowHeight: 50 }),
        flatten,
        scrollHeight,
        scrollTop,
        virtual,
        keyEntities,
        mergeSpan,
      )
    })
    await settle()
    const before = calRuns
    flag.value = true
    await settle()
    assert.equal(calRuns, before, 'flag 变化不应触发仅做探测的 watchEffect 重跑')
    h.unmount()
  })

  it('连续多个合并组随滚动正确切换锚点', async () => {
    const GROUP_SIZE = 5
    const flatten = vue.shallowRef(makeFlat(100))
    const scrollHeight = vue.ref(200) // 视口 4 行
    const scrollTop = vue.ref(0)
    const virtual = vue.ref(true)
    const keyEntities = vue.shallowRef({})
    const allColumns = makeColumns(({ index }) => ({
      props: { rowSpan: index % GROUP_SIZE === 0 ? GROUP_SIZE : 0 },
    }))
    const mergeSpan = useMergeSpan(flatten, allColumns, vue.ref(undefined))
    const h = withSetup(() =>
      useCal(
        props({ rowHeight: 50 }),
        flatten,
        scrollHeight,
        scrollTop,
        virtual,
        keyEntities,
        mergeSpan,
      ),
    )
    await settle()
    for (let group = 0; group < 10; group++) {
      scrollTop.value = (group * GROUP_SIZE + 2) * 50
      await settle()
      assert.equal(
        h.result.startIndex.value,
        group * GROUP_SIZE,
        `第 ${group} 组应回补到 ${group * GROUP_SIZE}`,
      )
    }
    h.unmount()
  })

  it('展开行 isExpandRow 不参与 rowSpan 探测', async () => {
    const flatten = vue.shallowRef(
      makeFlat(50).map((r: any, i: number) => (i === 20 ? { ...r, isExpandRow: true } : r)),
    )
    const allColumns = vue.shallowRef([
      {
        key: 'a',
        dataIndex: 'a',
        columnKey: 'a',
        columnIndex: 0,
        customRender: ({ index }: any) => ({ props: { rowSpan: index % 10 === 0 ? 10 : 0 } }),
      },
    ])
    const mergeSpan = useMergeSpan(flatten, allColumns, vue.ref(undefined))
    // 行 20 是展开行，getMaxRowSpan 返回 1，不作为合并锚点回补；仍应回补到更早的真实锚点 10
    // （行 10 rowSpan=10 覆盖 10..19，不覆盖 26；因此不回补，保持 rawStartIndex=25）
    assert.equal(mergeSpan.findMergeAnchoredStart(25, 50, 26), 25)
  })
})
