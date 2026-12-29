import assert from 'node:assert/strict'
import test from 'node:test'

import { getRowLoadState, writeChildrenByIndexs } from '../src/utils/treeLazyLoad'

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
  const data = [{ id: 1 }, { id: 2 }]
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
  const data = [{ id: 1, children: [{ id: 11, children: [{ id: 111 }] }, { id: 12 }] }, { id: 2 }]
  const next = writeChildrenByIndexs(data, [0, 1], 'children', [{ id: 121 }])
  assert.deepEqual(next[0].children[1].children, [{ id: 121 }])
  assert.deepEqual(next[0].children[0].children, [{ id: 111 }])
  assert.equal(next[0].children[1].id, 12)
  assert.equal(data[0].children[1].children, undefined)
})

test('writeChildrenByIndexs: 空路径原样返回同一引用', () => {
  const data = [{ id: 1 }]
  assert.equal(writeChildrenByIndexs(data, [], 'children', [{ id: 11 }]), data)
})

test('writeChildrenByIndexs: 越界或非法索引原样返回 data', () => {
  const data = [{ id: 1 }]
  const children = [{ id: 11 }]
  for (const indexs of [[5], [-1], [1.5], [NaN]]) {
    assert.equal(writeChildrenByIndexs(data, indexs, 'children', children), data)
  }
  assert.equal(Object.prototype.hasOwnProperty.call(data, '-1'), false)
  assert.equal(data.length, 1)
})

test('writeChildrenByIndexs: 嵌套路径同样受边界保护', () => {
  const data = [{ id: 1, children: [{ id: 11 }] }]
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
  const data = [{ id: 1, subList: [{ id: 11 }] }, { id: 2 }]
  const next = writeChildrenByIndexs(data, [0, 0], 'subList', [{ id: 111 }])
  assert.deepEqual(next[0].subList[0].subList, [{ id: 111 }])
  assert.equal(next[0].subList[0].id, 11)
  assert.equal(data[0].subList[0].subList, undefined)
  assert.notEqual(next, data)
})

test('loadChildren: 展开未加载节点触发 loadData、写回 rawData 并 emit', async () => {
  const { shallowRef, computed, nextTick } = await import('vue')
  const { useTreeLazyLoad } = await import('../src/hooks/core/useTreeLazyLoad')
  const rows = [{ id: 1, name: 'root' }]
  const rawData = shallowRef<any[]>(rows)
  const emitted: any[] = []
  const calls: any[] = []
  const hook = useTreeLazyLoad({
    props: {
      loadData: async (record: any) => {
        calls.push(record)
        return [{ id: 2, name: 'child' }]
      },
    },
    rawData,
    childrenColumnName: computed(() => 'children'),
    getIndexsByKey: (key: any) => (key === 1 ? [0] : undefined),
    emitDataSourceChange: (data: any[]) => emitted.push(data),
  } as any)

  await hook.loadChildren(rows[0], 1)
  await nextTick()

  assert.equal(calls.length, 1)
  assert.equal(rawData.value[0].children.length, 1)
  assert.equal(rawData.value[0].children[0].id, 2)
  assert.equal(emitted.length, 1)
  assert.equal(emitted[0], rawData.value)
  assert.equal(hook.loadingKeys.value.has(1), false)
})

test('loadChildren: 加载中重复调用不重复请求', async () => {
  const { shallowRef, computed } = await import('vue')
  const { useTreeLazyLoad } = await import('../src/hooks/core/useTreeLazyLoad')
  let resolveFn!: (v: any[]) => void
  let calls = 0
  const hook = useTreeLazyLoad({
    props: {
      loadData: () => {
        calls++
        return new Promise((resolve) => {
          resolveFn = resolve
        })
      },
    },
    rawData: shallowRef<any[]>([{ id: 1 }]),
    childrenColumnName: computed(() => 'children'),
    getIndexsByKey: () => [0],
    emitDataSourceChange: () => {},
  } as any)

  const p1 = hook.loadChildren({ id: 1 }, 1)
  assert.equal(hook.loadingKeys.value.has(1), true)
  await hook.loadChildren({ id: 1 }, 1)
  assert.equal(calls, 1)
  resolveFn([{ id: 2 }])
  await p1
})

test('loadChildren: 失败触发 onLoadError、不写 children 且可重试', async () => {
  const { shallowRef, computed } = await import('vue')
  const { useTreeLazyLoad } = await import('../src/hooks/core/useTreeLazyLoad')
  const errors: any[] = []
  let calls = 0
  const hook = useTreeLazyLoad({
    props: {
      loadData: async () => {
        calls++
        if (calls === 1) throw new Error('network')
        return [{ id: 2 }]
      },
      onLoadError: (err: Error, record: any) => errors.push([err.message, record.id]),
    },
    rawData: shallowRef<any[]>([{ id: 1 }]),
    childrenColumnName: computed(() => 'children'),
    getIndexsByKey: () => [0],
    emitDataSourceChange: () => {},
  } as any)

  await hook.loadChildren({ id: 1 }, 1)
  assert.equal(errors.length, 1)
  assert.deepEqual(errors[0], ['network', 1])
  assert.equal(hook.loadingKeys.value.has(1), false)

  await hook.loadChildren({ id: 1 }, 1)
  assert.equal(calls, 2)
})

test('loadChildren: 叶子行或加载期间路径消失均不写回', async () => {
  const { shallowRef, computed } = await import('vue')
  const { useTreeLazyLoad } = await import('../src/hooks/core/useTreeLazyLoad')
  let calls = 0
  const rawData = shallowRef<any[]>([{ id: 1 }])
  const hook = useTreeLazyLoad({
    props: {
      loadData: async () => {
        calls++
        return [{ id: 2 }]
      },
    },
    rawData,
    childrenColumnName: computed(() => 'children'),
    getIndexsByKey: () => undefined,
    emitDataSourceChange: () => {},
  } as any)

  await hook.loadChildren({ id: 1, isLeaf: true }, 1)
  assert.equal(calls, 0)
  await hook.loadChildren({ id: 1 }, 1)
  assert.equal(calls, 1)
  assert.equal(rawData.value[0].children, undefined)
})
