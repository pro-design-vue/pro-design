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
