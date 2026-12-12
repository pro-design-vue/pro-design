import assert from 'node:assert/strict'
import test from 'node:test'
import { h } from 'vue'

import { convertChildrenToColumns } from '../src/utils/util'

test('convertChildrenToColumns returns empty array for empty input', () => {
  assert.deepEqual(convertChildrenToColumns(), [])
  assert.deepEqual(convertChildrenToColumns([]), [])
})

test('convertChildrenToColumns maps vnode props and camelizes kebab keys', () => {
  const columns = convertChildrenToColumns([
    h('div', { title: '姓名', dataIndex: 'name', 'hide-in-search': true }),
  ])
  assert.equal(columns.length, 1)
  assert.equal(columns[0]!.title, '姓名')
  assert.equal(columns[0]!.dataIndex, 'name')
  assert.equal((columns[0] as any).hideInSearch, true)
})

test('convertChildrenToColumns keeps vnode key and default slot as customRender', () => {
  // 组件型 vnode 才会保留插槽对象（普通元素的 default 插槽会被 Vue 立即展开）
  const Column = { name: 'ProTableColumn' }
  const render = () => 'cell'
  const columns = convertChildrenToColumns([
    h(Column, { key: 'col-a', title: 'A' }, { default: render }),
  ])
  assert.equal(columns[0]!.key, 'col-a')
  assert.equal(columns[0]!.customRender, render)
})

test('convertChildrenToColumns recurses into column groups', () => {
  const Group = { __S_TABLE_COLUMN_GROUP: true }
  const columns = convertChildrenToColumns([
    h(
      Group,
      { key: 'group', title: '分组' },
      {
        default: () => [h('div', { title: '子列', dataIndex: 'child' })],
      },
    ),
  ])
  assert.equal(columns.length, 1)
  assert.equal(columns[0]!.children?.length, 1)
  assert.equal(columns[0]!.children?.[0]!.dataIndex, 'child')
})
