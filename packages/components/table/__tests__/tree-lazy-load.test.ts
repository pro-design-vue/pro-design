import assert from 'node:assert/strict'
import test, { before, describe, it } from 'node:test'

import { installPerfEnv, flushFrames } from './perf/perf-env'
import { getRowLoadState, writeChildrenByIndexs } from '../src/utils/treeLazyLoad'

// runtime-dom 在模块加载时捕获 document，installPerfEnv 会注入 jsdom 全局并注册
// .vue 即时编译钩子；需在动态导入 vue 之前安装，且避免与手动 JSDOM 重复注入冲突。
installPerfEnv()

let vue: any
let ProTable: any

function mountTable(options: { props: Record<string, any> }) {
  const { createApp, nextTick, h, defineComponent, ref } = vue
  const root = document.createElement('div')
  document.body.appendChild(root)
  const props = ref({ ...options.props })
  const Wrapper = defineComponent({
    setup() {
      return () => h(ProTable, { ...props.value })
    },
  })
  const app = createApp(Wrapper)
  app.config.warnHandler = () => {}
  app.mount(root)
  return {
    root,
    props,
    async settle(times = 5) {
      for (let i = 0; i < times; i++) {
        await nextTick()
        flushFrames(2)
      }
      await nextTick()
    },
    queryAll(selector: string) {
      return Array.from(root.querySelectorAll(selector))
    },
    unmount() {
      app.unmount()
      root.remove()
    },
  }
}

async function setupTreeLazyLoad(options: {
  props: Record<string, any>
  data?: any[]
  getIndexsByKey?: (key: any) => number[] | undefined
  onLoadFailed?: (key: any, record: any) => void
}) {
  const { createApp, computed, shallowRef } = await import('vue')
  const { useTreeLazyLoad } = await import('../src/hooks/core/useTreeLazyLoad')
  const rawData = shallowRef<any[]>(options.data ?? [])
  const emitted: any[] = []
  let hook!: ReturnType<typeof useTreeLazyLoad>
  const app = createApp({
    setup() {
      hook = useTreeLazyLoad({
        props: options.props as any,
        rawData,
        childrenColumnName: computed(() => 'children'),
        getIndexsByKey: options.getIndexsByKey ?? (() => undefined),
        emitDataSourceChange: (data) => {
          emitted.push(data)
        },
        onLoadFailed: options.onLoadFailed,
      })
      return () => null
    },
  })
  const el = document.createElement('div')
  document.body.appendChild(el)
  app.mount(el)
  return {
    hook,
    rawData,
    emitted,
    unmount: () => {
      app.unmount()
      el.remove()
    },
  }
}

test('getRowLoadState: 无 children 字段且配置 loadData 时为 loadable', () => {
  assert.equal(getRowLoadState({ id: 1 }, 'children', { loadData: async () => [] }), 'loadable')
})

test('getRowLoadState: children 为 null 且配置 loadData 时为 loadable', () => {
  const opts = { loadData: async () => [] }
  assert.equal(getRowLoadState({ id: 1, children: null }, 'children', opts), 'loadable')
  assert.equal(getRowLoadState({ id: 1, children: null }, 'children', {}), 'none')
})

test('getRowLoadState: 无 children 字段且未配置 loadData 时为 none', () => {
  assert.equal(getRowLoadState({ id: 1 }, 'children', {}), 'none')
})

test('getRowLoadState: 非对象 record 返回 none', () => {
  const opts = { loadData: async () => [] }
  for (const record of [null, undefined, 0, 42, '', 'row', true, false]) {
    assert.equal(getRowLoadState(record, 'children', opts), 'none')
  }
  assert.equal(getRowLoadState(null, 'children', {}), 'none')
})

test('getRowLoadState: children 为数组按长度区分 loaded / leaf', () => {
  const opts = { loadData: async () => [] }
  assert.equal(getRowLoadState({ id: 1, children: [{ id: 2 }] }, 'children', opts), 'loaded')
  assert.equal(getRowLoadState({ id: 1, children: [] }, 'children', opts), 'leaf')
})

test('getRowLoadState: isLeaf 字段或 rowIsLeaf 优先判定为 leaf', () => {
  const opts = { loadData: async () => [], rowIsLeaf: (r: any) => r.noChild === true }
  assert.equal(getRowLoadState({ id: 1, isLeaf: true }, 'children', opts), 'leaf')
  assert.equal(getRowLoadState({ id: 1, noChild: true }, 'children', opts), 'leaf')
  assert.equal(
    getRowLoadState({ id: 1, children: [{ id: 2 }], isLeaf: true }, 'children', opts),
    'leaf',
  )
})

test('getRowLoadState: 自定义 childrenColumnName 生效', () => {
  const opts = { loadData: async () => [] }
  assert.equal(getRowLoadState({ id: 1, subList: [{ id: 2 }] }, 'subList', opts), 'loaded')
  assert.equal(getRowLoadState({ id: 1 }, 'subList', opts), 'loadable')
})

test('writeChildrenByIndexs: 根级写回保持原数组不变', () => {
  const data: any[] = [{ id: 1 }, { id: 2 }]
  const next = writeChildrenByIndexs(data, [0], 'children', [{ id: 11 }])
  assert.deepEqual(
    next.map((r) => r.id),
    [1, 2],
  )
  assert.deepEqual(next[0].children, [{ id: 11 }])
  assert.equal(data[0].children, undefined)
  assert.notEqual(next, data)
  assert.notEqual(next[0], data[0])
})

test('writeChildrenByIndexs: 嵌套路径写回只替换目标分支', () => {
  const data: any[] = [
    { id: 1, children: [{ id: 11, children: [{ id: 111 }] }, { id: 12 }] },
    { id: 2 },
  ]
  const next = writeChildrenByIndexs(data, [0, 1], 'children', [{ id: 121 }])
  assert.deepEqual(next[0].children[1].children, [{ id: 121 }])
  assert.deepEqual(next[0].children[0].children, [{ id: 111 }])
  assert.equal(next[0].children[1].id, 12)
  assert.equal(data[0].children[1].children, undefined)
})

test('writeChildrenByIndexs: 空路径原样返回同一引用', () => {
  const data: any[] = [{ id: 1 }]
  assert.equal(writeChildrenByIndexs(data, [], 'children', [{ id: 11 }]), data)
})

test('writeChildrenByIndexs: 越界或非法索引原样返回 data', () => {
  const data: any[] = [{ id: 1 }]
  const children = [{ id: 11 }]
  for (const indexs of [[5], [-1], [1.5], [NaN]]) {
    assert.equal(writeChildrenByIndexs(data, indexs, 'children', children), data)
  }
  assert.equal(Object.prototype.hasOwnProperty.call(data, '-1'), false)
  assert.equal(data.length, 1)
})

test('writeChildrenByIndexs: 嵌套路径同样受边界保护', () => {
  const data: any[] = [{ id: 1, children: [{ id: 11 }] }]
  for (const indexs of [
    [0, 5],
    [0, -1],
    [9, 0],
  ]) {
    const result = writeChildrenByIndexs(data, indexs, 'children', [{ id: 111 }])
    assert.deepEqual(result, data)
    assert.equal(result[0].children, data[0].children)
    assert.equal(Object.prototype.hasOwnProperty.call(data[0].children, '-1'), false)
    assert.equal(data[0].children.length, 1)
    assert.equal(data[0].children[0].children, undefined)
  }
})

test('writeChildrenByIndexs: 自定义 childrenColumnName 写回生效', () => {
  const data: any[] = [{ id: 1, subList: [{ id: 11 }] }, { id: 2 }]
  const next = writeChildrenByIndexs(data, [0, 0], 'subList', [{ id: 111 }])
  assert.deepEqual(next[0].subList[0].subList, [{ id: 111 }])
  assert.equal(next[0].subList[0].id, 11)
  assert.equal(data[0].subList[0].subList, undefined)
  assert.notEqual(next, data)
})

test('loadChildren: 展开未加载节点触发 loadData、写回 rawData 并 emit', async () => {
  const { nextTick } = await import('vue')
  const rows: any[] = [{ id: 1, name: 'root' }]
  const calls: any[] = []
  const { hook, rawData, emitted, unmount } = await setupTreeLazyLoad({
    props: {
      loadData: async (record: any) => {
        calls.push(record)
        return [{ id: 2, name: 'child' }]
      },
    },
    data: rows,
    getIndexsByKey: (key: any) => (key === 1 ? [0] : undefined),
  })

  await hook.loadChildren(rows[0], 1)
  await nextTick()

  assert.equal(calls.length, 1)
  assert.equal(rawData.value[0].children.length, 1)
  assert.equal(rawData.value[0].children[0].id, 2)
  assert.equal(emitted.length, 1)
  assert.equal(emitted[0], rawData.value)
  assert.equal(hook.loadingKeys.value.has(1), false)
  unmount()
})

test('loadChildren: 加载中重复调用不重复请求', async () => {
  let resolveFn!: (v: any[]) => void
  let calls = 0
  const { hook, unmount } = await setupTreeLazyLoad({
    props: {
      loadData: () => {
        calls++
        return new Promise((resolve) => {
          resolveFn = resolve
        })
      },
    },
    data: [{ id: 1 }],
    getIndexsByKey: () => [0],
  })

  const p1 = hook.loadChildren({ id: 1 }, 1)
  assert.equal(hook.loadingKeys.value.has(1), true)
  await hook.loadChildren({ id: 1 }, 1)
  assert.equal(calls, 1)
  resolveFn([{ id: 2 }])
  await p1
  unmount()
})

test('loadChildren: 失败触发 onLoadError、不写 children 且可重试', async () => {
  const errors: any[] = []
  let calls = 0
  const { hook, rawData, unmount } = await setupTreeLazyLoad({
    props: {
      loadData: async () => {
        calls++
        if (calls === 1) throw new Error('network')
        if (calls === 3) throw 'string failure'
        return [{ id: 2 }]
      },
      onLoadError: (err: Error, record: any) => errors.push([err.message, record.id]),
    },
    data: [{ id: 1 }],
    getIndexsByKey: () => [0],
  })

  await hook.loadChildren({ id: 1 }, 1)
  assert.equal(errors.length, 1)
  assert.deepEqual(errors[0], ['network', 1])
  assert.equal(hook.loadingKeys.value.has(1), false)

  await hook.loadChildren({ id: 1 }, 1)
  assert.equal(calls, 2)
  assert.equal(rawData.value[0].children.length, 1)

  await hook.loadChildren({ id: 1 }, 1)
  assert.equal(errors.length, 2)
  assert.deepEqual(errors[1], ['string failure', 1])
  unmount()
})

test('loadChildren: 失败触发 onLoadFailed，成功或卸载后不触发', async () => {
  const failed: any[] = []
  let calls = 0
  const { hook, unmount } = await setupTreeLazyLoad({
    props: {
      loadData: async () => {
        calls++
        if (calls === 1) throw new Error('network')
        return [{ id: 2 }]
      },
    },
    data: [{ id: 1 }],
    getIndexsByKey: () => [0],
    onLoadFailed: (key, record) => failed.push([key, record.id]),
  })

  await hook.loadChildren({ id: 1 }, 1)
  assert.deepEqual(failed, [[1, 1]])

  await hook.loadChildren({ id: 1 }, 1)
  assert.equal(failed.length, 1)
  unmount()

  let rejectFn!: (reason?: any) => void
  const pending = await setupTreeLazyLoad({
    props: {
      loadData: () =>
        new Promise((_resolve, reject) => {
          rejectFn = reject
        }),
    },
    data: [{ id: 1 }],
    getIndexsByKey: () => [0],
    onLoadFailed: () => {
      assert.fail('卸载后不应触发 onLoadFailed')
    },
  })

  const failing = pending.hook.loadChildren({ id: 1 }, 1)
  pending.unmount()
  rejectFn(new Error('network'))
  await failing
})

test('loadChildren: onLoadError 抛错时仍触发 onLoadFailed', async () => {
  const failed: any[] = []
  const { hook, unmount } = await setupTreeLazyLoad({
    props: {
      loadData: async () => {
        throw new Error('network')
      },
      onLoadError: () => {
        throw new Error('user onLoadError crashed')
      },
    },
    data: [{ id: 1 }],
    getIndexsByKey: () => [0],
    onLoadFailed: (key, record) => failed.push([key, record.id]),
  })

  await hook.loadChildren({ id: 1 }, 1)
  assert.deepEqual(failed, [[1, 1]])
  assert.equal(hook.loadingKeys.value.has(1), false)
  unmount()
})

test('loadChildren: 叶子行或加载期间路径消失均不写回', async () => {
  let path: number[] | undefined = undefined
  let calls = 0
  const { hook, rawData, emitted, unmount } = await setupTreeLazyLoad({
    props: {
      loadData: async () => {
        calls++
        return [{ id: 2 }]
      },
    },
    data: [{ id: 1 }],
    getIndexsByKey: () => path,
  })

  await hook.loadChildren({ id: 1, isLeaf: true }, 1)
  assert.equal(calls, 0)
  await hook.loadChildren({ id: 1 }, 1)
  assert.equal(calls, 1)
  assert.equal(rawData.value[0].children, undefined)
  assert.equal(emitted.length, 0)

  // 路径越界时 writeChildrenByIndexs 返回原引用，不应产生无意义的 emit
  path = [5]
  await hook.loadChildren({ id: 1 }, 1)
  assert.equal(calls, 2)
  assert.equal(rawData.value[0].children, undefined)
  assert.equal(emitted.length, 0)
  unmount()
})

test('loadChildren: 卸载后异步完成不写回 rawData、不 emit、不触发 onLoadError', async () => {
  let resolveFn!: (v: any[]) => void
  const rows: any[] = [{ id: 1, name: 'root' }]
  const resolved = await setupTreeLazyLoad({
    props: {
      loadData: () =>
        new Promise((resolve) => {
          resolveFn = resolve
        }),
      onLoadError: () => {
        assert.fail('卸载后不应触发 onLoadError')
      },
    },
    data: rows,
    getIndexsByKey: () => [0],
  })

  const pending = resolved.hook.loadChildren(rows[0], 1)
  resolved.unmount()
  resolveFn([{ id: 2 }])
  await pending
  assert.equal(resolved.rawData.value, rows)
  assert.equal(resolved.rawData.value[0].children, undefined)
  assert.equal(resolved.emitted.length, 0)

  let rejectFn!: (reason?: any) => void
  const rejected = await setupTreeLazyLoad({
    props: {
      loadData: () =>
        new Promise((_resolve, reject) => {
          rejectFn = reject
        }),
      onLoadError: () => {
        assert.fail('卸载后不应触发 onLoadError')
      },
    },
    data: [{ id: 1 }],
    getIndexsByKey: () => [0],
  })

  const failing = rejected.hook.loadChildren({ id: 1 }, 1)
  rejected.unmount()
  rejectFn(new Error('network'))
  await failing
  assert.equal(rejected.rawData.value[0].children, undefined)
  assert.equal(rejected.emitted.length, 0)
})

describe('ProTable 树形异步加载（组件级）', () => {
  before(async () => {
    vue = await import('vue')
    ProTable = (await import('../index')).default
  })

  it('初始无 children 也能进入树形模式并展开加载子节点', async () => {
    const calls: any[] = []
    const table = mountTable({
      props: {
        columns: [{ title: '名称', dataIndex: 'name' }],
        dataSource: [{ id: 1, name: '根节点' }],
        rowKey: 'id',
        pagination: false,
        search: false,
        toolBar: false,
        loadData: async (record: any) => {
          calls.push(record.id)
          return [{ id: 2, name: '子节点' }]
        },
      },
    })
    await table.settle()

    const icons = table.queryAll('.pro-table-row-expand-icon')
    assert.equal(icons.length >= 1, true)
    ;(icons[0] as HTMLElement).dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await table.settle(8)
    await new Promise((r) => setTimeout(r, 30))
    await table.settle()

    assert.deepEqual(calls, [1])
    assert.equal(table.root.textContent?.includes('子节点'), true)
    table.unmount()
  })

  it('loadData 返回 [] 后该行变叶子且不再重复触发', async () => {
    let calls = 0
    const table = mountTable({
      props: {
        columns: [{ title: '名称', dataIndex: 'name' }],
        dataSource: [{ id: 1, name: '根节点' }],
        rowKey: 'id',
        pagination: false,
        search: false,
        toolBar: false,
        loadData: async () => {
          calls++
          return []
        },
      },
    })
    await table.settle()
    const icon = table.queryAll('.pro-table-row-expand-icon')[0] as HTMLElement
    assert.equal(table.queryAll('.pro-table-row-expand-icon-collapsed').length, 1)

    icon.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await table.settle(8)
    await new Promise((r) => setTimeout(r, 30))
    await table.settle()

    assert.equal(calls, 1)
    // 子节点为空后该行变为叶子，不再展示可展开（折叠）图标
    assert.equal(table.queryAll('.pro-table-row-expand-icon-collapsed').length, 0)

    icon.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await table.settle(8)
    await new Promise((r) => setTimeout(r, 30))
    assert.equal(calls, 1)
    table.unmount()
  })

  it('isLeaf 为 true 的行不显示可展开图标', async () => {
    let calls = 0
    const table = mountTable({
      props: {
        columns: [{ title: '名称', dataIndex: 'name' }],
        dataSource: [
          { id: 1, name: '可加载' },
          { id: 2, name: '叶子', isLeaf: true },
        ],
        rowKey: 'id',
        pagination: false,
        search: false,
        toolBar: false,
        loadData: async () => {
          calls++
          return []
        },
      },
    })
    await table.settle()
    const expandable = table.queryAll('.pro-table-row-expand-icon-collapsed')
    assert.equal(expandable.length, 1)
    assert.equal(calls, 0)
    table.unmount()
  })

  it('加载失败触发 onLoadError 且可再次点击重试', async () => {
    const errors: string[] = []
    let calls = 0
    const table = mountTable({
      props: {
        columns: [{ title: '名称', dataIndex: 'name' }],
        dataSource: [{ id: 1, name: '根节点' }],
        rowKey: 'id',
        pagination: false,
        search: false,
        toolBar: false,
        loadData: async () => {
          calls++
          if (calls === 1) throw new Error('fail')
          return [{ id: 2, name: '重试成功' }]
        },
        onLoadError: (err: Error) => errors.push(err.message),
      },
    })
    await table.settle()
    const icon = table.queryAll('.pro-table-row-expand-icon')[0] as HTMLElement
    icon.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await table.settle(8)
    await new Promise((r) => setTimeout(r, 30))
    assert.deepEqual(errors, ['fail'])
    assert.equal(table.root.textContent?.includes('重试成功'), false)

    icon.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await table.settle(8)
    await new Promise((r) => setTimeout(r, 30))
    await table.settle()
    assert.equal(calls, 2)
    assert.equal(table.root.textContent?.includes('重试成功'), true)
    table.unmount()
  })

  it('加载失败回滚展开态：最终 emit 的 key 列表不含失败 key 且图标恢复折叠', async () => {
    const updateEvents: any[] = []
    const changeEvents: any[] = []
    const expandEvents: any[] = []
    let calls = 0
    const table = mountTable({
      props: {
        columns: [{ title: '名称', dataIndex: 'name' }],
        dataSource: [{ id: 1, name: '根节点' }],
        rowKey: 'id',
        pagination: false,
        search: false,
        toolBar: false,
        loadData: async () => {
          calls++
          throw new Error('fail')
        },
        'onUpdate:expandedRowKeys': (keys: any[]) => updateEvents.push(keys),
        onExpand: (expanded: boolean, record: any) => expandEvents.push([expanded, record.id]),
        onExpandedRowsChange: (keys: any[]) => changeEvents.push(keys),
      },
    })
    await table.settle()
    const icon = table.queryAll('.pro-table-row-expand-icon')[0] as HTMLElement
    assert.equal(icon.classList.contains('pro-table-row-expand-icon-collapsed'), true)

    icon.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await table.settle(8)
    await new Promise((r) => setTimeout(r, 30))
    await table.settle()

    assert.equal(calls, 1)
    assert.deepEqual(updateEvents, [[1], []])
    assert.deepEqual(changeEvents, [[1], []])
    assert.deepEqual(
      expandEvents,
      [
        [true, 1],
        [false, 1],
      ],
      '失败回滚时 @expand 应成对触发',
    )
    const afterIcon = table.queryAll('.pro-table-row-expand-icon')[0] as HTMLElement
    assert.equal(afterIcon.classList.contains('pro-table-row-expand-icon-collapsed'), true)
    assert.equal(afterIcon.classList.contains('pro-table-row-expand-icon-expanded'), false)
    table.unmount()
  })

  it('受控模式下加载失败请求父组件回滚且不改写内部默认展开态', async () => {
    const updateEvents: any[] = []
    const changeEvents: any[] = []
    let calls = 0
    const table = mountTable({
      props: {
        columns: [{ title: '名称', dataIndex: 'name' }],
        dataSource: [{ id: 1, name: '根节点' }],
        rowKey: 'id',
        pagination: false,
        search: false,
        toolBar: false,
        expandedRowKeys: [],
        loadData: async () => {
          calls++
          throw new Error('fail')
        },
        'onUpdate:expandedRowKeys': (keys: any[]) => {
          updateEvents.push(keys)
          table.props.value = { ...table.props.value, expandedRowKeys: keys }
        },
        onExpandedRowsChange: (keys: any[]) => changeEvents.push(keys),
      },
    })
    await table.settle()
    const icon = table.queryAll('.pro-table-row-expand-icon')[0] as HTMLElement
    icon.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await table.settle(8)
    await new Promise((r) => setTimeout(r, 30))
    await table.settle()

    assert.equal(calls, 1)
    // 首次展开请求 [1]，失败后回滚请求 []（由父组件移除失败 key）
    assert.deepEqual(updateEvents, [[1], []])
    assert.deepEqual(changeEvents, [[1], []])
    const afterIcon = table.queryAll('.pro-table-row-expand-icon')[0] as HTMLElement
    assert.equal(afterIcon.classList.contains('pro-table-row-expand-icon-collapsed'), true)

    // 切回非受控态，内部 defaultExpandedRowKeys 应仍为空（未被受控流程污染）
    table.props.value = { ...table.props.value, expandedRowKeys: undefined }
    await table.settle()
    const uncontrolledIcon = table.queryAll('.pro-table-row-expand-icon')[0] as HTMLElement
    assert.equal(uncontrolledIcon.classList.contains('pro-table-row-expand-icon-collapsed'), true)
    table.unmount()
  })

  it('加载期间父组件先折叠该行，失败后不再重复 emit 回滚', async () => {
    const updateEvents: any[] = []
    const changeEvents: any[] = []
    let rejectFn!: (reason?: any) => void
    const table = mountTable({
      props: {
        columns: [{ title: '名称', dataIndex: 'name' }],
        dataSource: [{ id: 1, name: '根节点' }],
        rowKey: 'id',
        pagination: false,
        search: false,
        toolBar: false,
        expandedRowKeys: [],
        loadData: () =>
          new Promise((_resolve, reject) => {
            rejectFn = reject
          }),
        'onUpdate:expandedRowKeys': (keys: any[]) => {
          updateEvents.push(keys)
          table.props.value = { ...table.props.value, expandedRowKeys: keys }
        },
        onExpandedRowsChange: (keys: any[]) => changeEvents.push(keys),
      },
    })
    await table.settle()
    const icon = table.queryAll('.pro-table-row-expand-icon')[0] as HTMLElement
    icon.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await table.settle(8)
    assert.deepEqual(updateEvents, [[1]])

    // 加载尚未结束时父组件主动折叠该行
    table.props.value = { ...table.props.value, expandedRowKeys: [] }
    await table.settle()
    const collapsedIcon = table.queryAll('.pro-table-row-expand-icon')[0] as HTMLElement
    assert.equal(collapsedIcon.classList.contains('pro-table-row-expand-icon-collapsed'), true)

    rejectFn(new Error('fail'))
    await table.settle(8)
    await new Promise((r) => setTimeout(r, 30))
    await table.settle()

    // 失败回滚不应再产生额外的 update:expandedRowKeys / expandedRowsChange
    assert.deepEqual(updateEvents, [[1]])
    assert.deepEqual(changeEvents, [[1]])
    table.unmount()
  })

  it('loadData 返回 undefined 时视为加载失败并回滚展开态，不把节点永久标记为叶子', async () => {
    let onLoadErrorCalls = 0
    const expandEvents: any[] = []
    const table = mountTable({
      props: {
        columns: [{ title: '名称', dataIndex: 'name' }],
        dataSource: [{ id: 1, name: '根节点' }],
        rowKey: 'id',
        pagination: false,
        search: false,
        toolBar: false,
        loadData: async () => undefined,
        onLoadError: () => onLoadErrorCalls++,
        onExpand: (expanded: boolean, record: any) => expandEvents.push([expanded, record.id]),
      },
    })
    await table.settle()
    const icon = table.queryAll('.pro-table-row-expand-icon')[0] as HTMLElement
    icon.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await table.settle(8)
    await new Promise((r) => setTimeout(r, 30))
    await table.settle()

    assert.equal(onLoadErrorCalls, 1)
    assert.deepEqual(expandEvents, [
      [true, 1],
      [false, 1],
    ])
    const afterIcon = table.queryAll('.pro-table-row-expand-icon')[0] as HTMLElement
    assert.equal(afterIcon.classList.contains('pro-table-row-expand-icon-collapsed'), true)
    table.unmount()
  })
})
