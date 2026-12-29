/**
 * 核心 hooks 深度测试：覆盖 useCal / useData / useFlattenRecords / useKVMap /
 * useContainer / useSelection / useColumnWidthByString / 滚动同步 / 自动滚动 / License。
 */
import assert from 'node:assert/strict'
import { before, describe, it } from 'node:test'

import { installPerfEnv, flushFrames } from './perf/perf-env'

installPerfEnv()

let vue: any
let hooks: Record<string, any>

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

/** 父组件 provide，子组件 inject（provide/inject 不会作用于同一组件实例） */
function withProvideInject<T>(provideFn: () => void, injectFn: () => T) {
  let result!: T
  const root = document.createElement('div')
  const Child = vue.defineComponent({
    setup() {
      result = injectFn()
      return () => null
    },
  })
  const Parent = vue.defineComponent({
    setup() {
      provideFn()
      return () => vue.h(Child)
    },
  })
  const app = vue.createApp(Parent)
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

before(async () => {
  vue = await import('vue')
  const [
    useCal,
    useData,
    useFlattenRecords,
    useKVMap,
    useContainer,
    useSelection,
    useColumnWidthByString,
    useHScrollSync,
    useVScrollSync,
    useAutoScroll,
    useLicense,
    licenseInfo,
    validLicense,
    decode,
  ] = await Promise.all([
    import('../src/hooks/useCal'),
    import('../src/hooks/useData'),
    import('../src/hooks/useFlattenRecords'),
    import('../src/hooks/useKVMap'),
    import('../src/hooks/useContainer'),
    import('../src/hooks/useRowSelection'),
    import('../src/hooks/useColumnWidthByString'),
    import('../src/hooks/useHScrollSync'),
    import('../src/hooks/useVScrollSync'),
    import('../src/hooks/useAutoScroll'),
    import('../src/hooks/useLicense'),
    import('../src/license/licenseInfo'),
    import('../src/license/validLicense'),
    import('../src/license/decode'),
  ])
  hooks = {
    useCal: useCal.default,
    useData: useData.default,
    useFlattenRecords: useFlattenRecords.default,
    useKVMap: useKVMap.default,
    useContainer: useContainer.useContainer,
    useSelection: useSelection.default,
    useColumnWidthByString: useColumnWidthByString.default,
    useHScrollSyncProvide: useHScrollSync.useHScrollSyncProvide,
    useHScrollSyncInject: useHScrollSync.useHScrollSyncInject,
    useVScrollSyncProvide: useVScrollSync.useVScrollSyncProvide,
    useVScrollSyncInject: useVScrollSync.useVScrollSyncInject,
    useAutoScroll: useAutoScroll.useAutoScroll,
    useLicense: useLicense.default,
    setLicenseKey: licenseInfo.setLicenseKey,
    getLicenseKey: licenseInfo.getLicenseKey,
    validLicense: validLicense.validLicense,
    base64Encode: decode.base64Encode,
    base64Decode: decode.base64Decode,
  }
})

const props = (extra: Record<string, any> = {}) =>
  ({
    prefixCls: 'pro-table',
    size: undefined,
    rowHeight: undefined,
    ...extra,
  }) as any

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

describe('useCal / useData 虚拟行位置与窗口', () => {
  it('固定行高构建 rowPosition 与 viewportHeight，并计算 getRowHeight', async () => {
    const flatten = vue.shallowRef(makeFlat(10))
    const scrollHeight = vue.ref(200)
    const scrollTop = vue.ref(0)
    const virtual = vue.ref(false)
    const keyEntities = vue.shallowRef({})
    const h = withSetup(() =>
      hooks.useCal(
        props({ rowHeight: 40 }),
        flatten,
        scrollHeight,
        scrollTop,
        virtual,
        keyEntities,
      ),
    )
    await settle()
    assert.equal(h.result.rowPosition.value.length, 10)
    assert.deepEqual(h.result.rowPosition.value.slice(0, 3), [0, 40, 80])
    assert.equal(h.result.viewportHeight.value, 400)
    assert.equal(h.result.getRowHeight(2, 3), 120)
    assert.equal(h.result.startIndex.value, 0)
    assert.equal(h.result.endIndex.value, 9)
    h.unmount()
  })

  it('虚拟模式随 scrollTop 推进 startIndex/endIndex 且 getRowPositionByKey 定位正确', async () => {
    const flatten = vue.shallowRef(makeFlat(1000))
    const scrollHeight = vue.ref(200)
    const scrollTop = vue.ref(0)
    const virtual = vue.ref(true)
    const keyEntities = vue.shallowRef(
      Object.fromEntries(
        makeFlat(1000).map((r) => [r.rowKey, { ...r, flattenIndex: r.flattenIndex }]),
      ),
    )
    const h = withSetup(() =>
      hooks.useCal(
        props({ rowHeight: 50 }),
        flatten,
        scrollHeight,
        scrollTop,
        virtual,
        keyEntities,
      ),
    )
    await settle()
    const firstStart = h.result.startIndex.value
    assert.equal(firstStart, 0)
    assert.ok(h.result.endIndex.value > 0 && h.result.endIndex.value < 50)

    scrollTop.value = 10_000
    await settle()
    assert.ok(
      h.result.startIndex.value >= 190,
      `滚动后 startIndex 应推进，实际 ${h.result.startIndex.value}`,
    )
    assert.equal(h.result.getRowPositionByKey(201), 10_000)
    h.unmount()
  })

  it('addRowHeight / removeRowHeight 动态调整行高', async () => {
    const flatten = vue.shallowRef(makeFlat(3))
    const scrollHeight = vue.ref(200)
    const scrollTop = vue.ref(0)
    const virtual = vue.ref(false)
    const keyEntities = vue.shallowRef({})
    const h = withSetup(() =>
      hooks.useCal(props(), flatten, scrollHeight, scrollTop, virtual, keyEntities),
    )
    await settle()
    const base = h.result.viewportHeight.value
    h.result.addRowHeight('u1', 1, 90)
    await settle(5)
    assert.ok(h.result.viewportHeight.value > base, '动态行高应增大总高度')
    h.result.removeRowHeight('u1')
    await settle(5)
    // removeRowHeight 取消登记后回退默认行高，避免退出编辑态后行高只增不减
    assert.equal(h.result.viewportHeight.value, base)
    h.unmount()
  })

  it('useData 按窗口切片并遵循 virtualMaxCount 上限', async () => {
    const flatten = vue.shallowRef(makeFlat(100))
    const rowPosition = vue.shallowRef(flatten.value.map((_, i) => i * 40))
    const startIndex = vue.ref(10)
    const endIndex = vue.ref(30)
    const draggingRowKey = vue.ref(null)
    const useAnimate = vue.ref(false)
    const keyMap = new Map(flatten.value.map((r) => [r.rowKey, r.flattenIndex]))
    const h = withSetup(() =>
      hooks.useData(
        props({ virtual: true, virtualMaxCount: 5 }),
        rowPosition,
        flatten,
        startIndex,
        endIndex,
        draggingRowKey,
        useAnimate,
        (key: any) => keyMap.get(key),
      ),
    )
    await settle()
    assert.equal(h.result.data.value.length, 5, 'virtualMaxCount=5 时应最多返回 5 行')
    assert.equal(h.result.data.value[0]?.rowKey, 11)
    assert.deepEqual(h.result.pos.value, [400, 440, 480, 520, 560])
    h.unmount()
  })

  it('useData 窗口平移时稳定槽位：留存行的下标与绝对位置不变（行回收）', async () => {
    const flatten = vue.shallowRef(makeFlat(100))
    const rowPosition = vue.shallowRef(flatten.value.map((_, i) => i * 40))
    const startIndex = vue.ref(0)
    const endIndex = vue.ref(24)
    const draggingRowKey = vue.ref(null)
    const useAnimate = vue.ref(false)
    const keyMap = new Map(flatten.value.map((r) => [r.rowKey, r.flattenIndex]))
    const h = withSetup(() =>
      hooks.useData(
        props({ virtual: true }),
        rowPosition,
        flatten,
        startIndex,
        endIndex,
        draggingRowKey,
        useAnimate,
        (key: any) => keyMap.get(key),
      ),
    )
    await settle()
    const before = new Map<number, { slot: number; pos: number }>()
    h.result.data.value.forEach((row: any, slot: number) => {
      before.set(row.rowKey, { slot, pos: h.result.pos.value[slot] })
    })
    assert.equal(before.size, 25)

    // 向下滚动 1 行：窗口从 0..24 平移到 1..25
    startIndex.value = 1
    endIndex.value = 25
    await settle()

    let reused = 0
    h.result.data.value.forEach((row: any, slot: number) => {
      const prev = before.get(row.rowKey)
      if (!prev) return
      reused++
      assert.equal(slot, prev.slot, `留存行 ${row.rowKey} 的槽位应保持不变`)
      assert.equal(h.result.pos.value[slot], prev.pos, `留存行 ${row.rowKey} 的绝对位置应保持不变`)
    })
    assert.equal(reused, 24, '应复用 24 个留存行，仅 1 个槽位接收新进入的行')
    assert.deepEqual(
      h.result.data.value.map((r: any) => r.rowKey).sort((a: number, b: number) => a - b),
      Array.from({ length: 25 }, (_, i) => i + 2),
      '窗口内的行集合应完整且无重复',
    )
    h.unmount()
  })
})

describe('useFlattenRecords / useKVMap 树形与 key 映射', () => {
  const tree = [
    {
      id: 1,
      name: 'root1',
      children: [
        { id: 11, name: 'child1', children: [{ id: 111, name: 'leaf' }] },
        { id: 12, name: 'child2' },
      ],
    },
    { id: 2, name: 'root2' },
  ]

  it('树形展开时拍平顺序、层级、keyEntities 与 isMyChildren 正确', async () => {
    const pageData = vue.shallowRef(tree)
    const childrenColumnName = vue.ref('children')
    const expanded = vue.shallowRef(new Set([1, 11]))
    const getRowKey = vue.computed(() => (r: any) => r.id)
    const expandType = vue.ref('nest')
    const rowSelection = vue.computed(() => undefined)
    const h = withSetup(() =>
      hooks.useFlattenRecords(
        pageData,
        childrenColumnName,
        expanded,
        getRowKey,
        expandType,
        rowSelection,
      ),
    )
    await settle()
    assert.deepEqual(
      h.result.flattenData.value.map((r: any) => r.rowKey),
      [1, 11, 111, 12, 2],
    )
    assert.equal(h.result.flattenData.value[2]?.level, 2)
    assert.equal(h.result.getRowFlattenIndexByKey(111), 2)
    assert.equal(h.result.isMyChildren(1, 111), true)
    assert.equal(h.result.isMyChildren(2, 111), false)
    assert.equal(h.result.keyEntities.value[11]?.parent?.rowKey, 1)
    h.unmount()
  })

  it('getCheckboxProps disabled 影响 pageDataEnableRowKeys 与 checkboxPropsMap', async () => {
    const pageData = vue.shallowRef([{ id: 1 }, { id: 2 }, { id: 3 }])
    const childrenColumnName = vue.ref('children')
    const expanded = vue.shallowRef(new Set())
    const getRowKey = vue.computed(() => (r: any) => r.id)
    const expandType = vue.ref('nest')
    const rowSelection = vue.computed(() => ({
      getCheckboxProps: (r: any) => ({ disabled: r.id === 2 }),
    }))
    const h = withSetup(() =>
      hooks.useFlattenRecords(
        pageData,
        childrenColumnName,
        expanded,
        getRowKey,
        expandType,
        rowSelection,
      ),
    )
    await settle()
    assert.deepEqual(h.result.pageDataEnableRowKeys.value, [1, 3])
    assert.equal(h.result.checkboxPropsMap.value.get(2)?.disabled, true)
    h.unmount()
  })

  it('expandType=row 时展开行以 __Internal__Expand__Key_ 插入', async () => {
    const pageData = vue.shallowRef([{ id: 1, children: [{ id: 11 }] }])
    const childrenColumnName = vue.ref('children')
    const expanded = vue.shallowRef(new Set([1]))
    const getRowKey = vue.computed(() => (r: any) => r.id)
    const expandType = vue.ref('row')
    const rowSelection = vue.computed(() => undefined)
    const h = withSetup(() =>
      hooks.useFlattenRecords(
        pageData,
        childrenColumnName,
        expanded,
        getRowKey,
        expandType,
        rowSelection,
      ),
    )
    await settle()
    assert.ok(
      h.result.flattenData.value.some((r: any) =>
        String(r.rowKey).startsWith('__Internal__Expand__Key_'),
      ),
    )
    h.unmount()
  })

  it('useKVMap 构建全量 key/索引路径/根 key 映射', async () => {
    const allData = vue.shallowRef(tree)
    const childrenColumnName = vue.ref('children')
    const getRowKey = vue.computed(() => (r: any) => r.id)
    const h = withSetup(() => hooks.useKVMap(allData, childrenColumnName, getRowKey))
    await settle()
    assert.equal(h.result.getRecordByKey(111)?.name, 'leaf')
    assert.deepEqual(h.result.getIndexsByKey(111), [0, 0, 0])
    assert.equal(h.result.getKeyByIndexs('0-0-0'), 111)
    assert.deepEqual(h.result.allDataRootRowKeys.value, [1, 2])
    assert.equal(h.result.allDataRowKeys.value.length, 5)
    h.unmount()
  })
})

describe('useContainer 列状态与持久化', () => {
  it('默认列状态全选、受控 size 与 onSizeChange', async () => {
    const onSizeChange: any[] = []
    const p = props({
      columns: [
        { title: 'A', dataIndex: 'a', key: 'a' },
        { title: 'B', dataIndex: 'b', key: 'b' },
      ],
      size: 'small',
      onSizeChange: (v: any) => onSizeChange.push(v),
    })
    const h = withSetup(() => hooks.useContainer(p))
    assert.equal(h.result.tableSize.value, 'small')
    h.result.setTableSize('large')
    await settle()
    assert.deepEqual(onSizeChange, ['large'])
    assert.ok('a' in h.result.defaultColumnKeyMap.value)
    assert.ok('b' in h.result.defaultColumnKeyMap.value)
    h.unmount()
  })

  it('columnsState localStorage 持久化与清空', async () => {
    window.localStorage.clear()
    const p = props({
      columns: [{ title: 'A', dataIndex: 'a', key: 'a' }],
      columnsState: { persistenceType: 'localStorage', persistenceKey: 'pt-cols-test' },
    })
    const h = withSetup(() => hooks.useContainer(p))
    h.result.setColumnsMap({ a: { show: false } })
    await settle()
    assert.equal(
      window.localStorage.getItem('pt-cols-test'),
      JSON.stringify({ a: { show: false } }),
    )
    h.result.clearPersistenceStorage()
    assert.equal(window.localStorage.getItem('pt-cols-test'), null)
    h.unmount()
  })
})

describe('useSelection 选择态', () => {
  const setupSelection = (
    extraProps: Record<string, any> = {},
    rowSelection: Record<string, any> = {},
  ) => {
    const data = [
      { id: 1, name: 'A' },
      { id: 2, name: 'B' },
      { id: 3, name: 'C' },
    ]
    const pageData = vue.shallowRef(data)
    const childrenColumnName = vue.ref('children')
    const expanded = vue.shallowRef(new Set())
    const getRowKey = vue.computed(() => (r: any) => r.id)
    const expandType = vue.ref('nest')
    const mergedRowSelection = vue.computed(() => rowSelection)
    const flat = withSetup(() =>
      hooks.useFlattenRecords(
        pageData,
        childrenColumnName,
        expanded,
        getRowKey,
        expandType,
        mergedRowSelection,
      ),
    )
    const kv = withSetup(() => hooks.useKVMap(pageData, childrenColumnName, getRowKey))
    const config: any = {
      prefixCls: vue.ref('pro-table'),
      pageData,
      getRowKey,
      getRecordByKey: kv.result.getRecordByKey,
      childrenColumnName,
      flattenData: flat.result.flattenData,
      keyEntities: flat.result.keyEntities,
      locale: vue.ref({}),
      checkboxPropsMap: flat.result.checkboxPropsMap,
      allDataRowKeys: kv.result.allDataRowKeys,
      allDataRootRowKeys: kv.result.allDataRootRowKeys,
      pageDataRowKeys: flat.result.pageDataRowKeys,
      pageDataEnableRowKeys: flat.result.pageDataEnableRowKeys,
    }
    const sel = withSetup(() =>
      hooks.useSelection(props(extraProps), mergedRowSelection, pageData, config),
    )
    return { flat, kv, sel, mergedRowSelection }
  }

  it('单选模式 derivedSelectedKeySet 仅保留一个 key', async () => {
    const ctx = setupSelection({ selectedRowKeys: [1, 2] }, { type: 'radio' })
    await settle()
    assert.deepEqual([...ctx.sel.result.derivedSelectedKeySet.value], [1])
    ctx.flat.unmount()
    ctx.kv.unmount()
    ctx.sel.unmount()
  })

  it('全选 / 反选 / 清空菜单与 checkedCurrentAll / Some 状态', async () => {
    const ctx = setupSelection({}, { selections: true })
    await settle()
    const all = ctx.sel.result.mergedSelections.value?.find((s: any) => s.key === 'all')
    const invert = ctx.sel.result.mergedSelections.value?.find((s: any) => s.key === 'invert')
    const none = ctx.sel.result.mergedSelections.value?.find((s: any) => s.key === 'none')
    assert.ok(all && invert && none, '应提供全选/反选/清空三个菜单项')

    all.onSelect()
    await settle()
    assert.equal(ctx.sel.result.checkedCurrentAll.value, true)
    assert.equal(ctx.sel.result.derivedSelectedKeySet.value.size, 3)

    none.onSelect()
    await settle()
    assert.equal(ctx.sel.result.derivedSelectedKeySet.value.size, 0)

    ctx.sel.result.setSelectedKeys([1])
    await settle()
    assert.equal(ctx.sel.result.checkedCurrentSome.value, true)
    invert.onSelect()
    await settle()
    assert.deepEqual([...ctx.sel.result.derivedSelectedKeySet.value].sort(), [2, 3])
    ctx.flat.unmount()
    ctx.kv.unmount()
    ctx.sel.unmount()
  })

  it('未显式配置 selections 时默认提供全选/反选/清空菜单，selections: false 关闭', async () => {
    const ctx = setupSelection({}, {})
    await settle()
    assert.deepEqual(
      ctx.sel.result.mergedSelections.value?.map((s: any) => s.key),
      ['all', 'invert', 'none'],
    )
    ctx.flat.unmount()
    ctx.kv.unmount()
    ctx.sel.unmount()

    const disabled = setupSelection({}, { selections: false })
    await settle()
    assert.equal(disabled.sel.result.mergedSelections.value, null)
    disabled.flat.unmount()
    disabled.kv.unmount()
    disabled.sel.unmount()
  })
})

describe('滚动同步与自动滚动工具', () => {
  it('useColumnWidthByString 解析数值/px 并缓存字符串宽度', () => {
    const parse = hooks.useColumnWidthByString()
    const container = document.createElement('div')
    assert.equal(parse(container, 1000, 150), 150)
    assert.equal(parse(container, 1000, '200px'), 200)
    assert.equal(parse(container, 1000, '200px'), 200)
    assert.equal(parse(container, 1000, undefined), 0)
  })

  it('useHScrollSyncProvide 同步多 DOM 并限制在 maxScrollLeft 内', async () => {
    const scrollLeft = vue.ref(0)
    const maxScrollLeft = vue.ref(100)
    const bodyWidth = vue.ref(500)
    const h = withProvideInject(
      () =>
        hooks.useHScrollSyncProvide({ scrollLeft, maxScrollLeft, bodyWidth, onScroll: () => {} }),
      () => hooks.useHScrollSyncInject(),
    )
    const d1 = document.createElement('div')
    const d2 = document.createElement('div')
    h.result.addHScrollDom(d1)
    h.result.addHScrollDom(d2)
    scrollLeft.value = 80
    await settle()
    assert.equal(d1.scrollLeft, 80)
    assert.equal(d2.scrollLeft, 80)
    scrollLeft.value = 500
    await settle()
    assert.equal(d1.scrollLeft, 100, '应被 maxScrollLeft 截断')
    h.result.removeHScrollDom(d1)
    h.unmount()
  })

  it('useVScrollSyncProvide 同步多 DOM 并触发 onScroll', async () => {
    const scrollTop = vue.ref(0)
    const maxScrollTop = vue.ref(200)
    const bodyWidth = vue.ref(400)
    let animateCalls = 0
    let scrollCalls = 0
    const h = withProvideInject(
      () =>
        hooks.useVScrollSyncProvide({
          scrollTop,
          maxScrollTop,
          bodyWidth,
          updateAnimate: () => animateCalls++,
          onScroll: () => scrollCalls++,
        }),
      () => hooks.useVScrollSyncInject(),
    )
    const d1 = document.createElement('div')
    h.result.addVScrollDom(d1)
    d1.scrollTop = 50
    d1.dispatchEvent(new window.Event('scroll'))
    await settle()
    assert.equal(scrollTop.value, 50)
    assert.ok(animateCalls >= 1)
    assert.ok(scrollCalls >= 1)
    h.result.removeVScrollDom(d1)
    h.unmount()
  })

  it('useAutoScroll 在边界触发 setVerticalPosition 并可清理', async () => {
    const scrollContainer = vue.ref(document.createElement('div'))
    scrollContainer.value!.getBoundingClientRect = () => ({
      left: 0,
      right: 200,
      top: 0,
      bottom: 200,
      width: 200,
      height: 200,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    })
    let pos = 0
    const calls: number[] = []
    const h = withSetup(() =>
      hooks.useAutoScroll({
        scrollContainer,
        scrollAxis: 'y',
        showVerticalScrollbar: vue.ref(true),
        showHorizontalScrollbar: vue.ref(false),
        getVerticalPosition: () => pos,
        setVerticalPosition: (v: number) => {
          pos = v
          calls.push(v)
        },
        getHorizontalPosition: () => 0,
        setHorizontalPosition: () => {},
      }),
    )
    h.result.check({ clientX: 100, clientY: 5 } as any)
    await new Promise((r) => setTimeout(r, 260))
    h.result.ensureCleared()
    assert.ok(calls.length >= 1, '靠近顶部边界应触发向上滚动')
    h.unmount()
  })
})

describe('License / 性能诊断', () => {
  it('useLicense 状态与水印初值可用', () => {
    const h = withSetup(() => hooks.useLicense())
    assert.equal(h.result.watermarkMsg.value, '')
    assert.equal(typeof h.result.status.value.code, 'number')
    h.unmount()
  })

  it('setLicenseKey / getLicenseKey / validLicense 链路', () => {
    hooks.setLicenseKey('')
    assert.equal(hooks.getLicenseKey(), '')
    const status = hooks.validLicense('')
    assert.equal(typeof status.code, 'number')
    assert.equal(hooks.base64Decode(hooks.base64Encode('pro-table')), 'pro-table')
  })
})
