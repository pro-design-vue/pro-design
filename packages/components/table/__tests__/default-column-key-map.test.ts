import assert from 'node:assert/strict'
import test from 'node:test'

import { buildDefaultColumnKeyMap } from '../src/utils/buildDefaultColumnKeyMap'

test('duplicate dataIndex without key gets unique keys and preserves fixed/disable', () => {
  const map = buildDefaultColumnKeyMap([
    { title: 'a', dataIndex: 'id', fixed: 'left' as const, disable: false },
    { title: 'b', dataIndex: 'id', fixed: 'right' as const, disable: true },
  ] as any[])

  assert.deepEqual(Object.keys(map).sort(), ['id-0', 'id-1'])
  assert.equal(map['id-0']!.fixed, 'left')
  assert.equal(map['id-1']!.fixed, 'right')
  assert.equal(map['id-1']!.disable, true)
  assert.equal(map['id-0']!.show, true)
})

test('single dataIndex keeps its original key', () => {
  const map = buildDefaultColumnKeyMap([
    { title: 'a', dataIndex: 'name', fixed: 'left' as const },
  ] as any[])

  assert.deepEqual(Object.keys(map), ['name'])
  assert.equal(map['name']!.fixed, 'left')
})

test('explicit key is preferred over dataIndex', () => {
  const map = buildDefaultColumnKeyMap([
    { title: 'a', key: 'foo', dataIndex: 'id', fixed: 'left' as const },
    { title: 'b', key: 'bar', dataIndex: 'id' },
  ] as any[])

  assert.deepEqual(Object.keys(map).sort(), ['bar', 'foo'])
})

test('positional keys are used when both key and dataIndex are absent', () => {
  const map = buildDefaultColumnKeyMap([
    { title: 'a', valueType: 'index' },
    { title: 'b', valueType: 'indexBorder' },
  ] as any[])

  assert.deepEqual(Object.keys(map).sort(), ['0', '1'])
})

test('columnsState.defaultValue is merged using disambiguated keys', () => {
  const map = buildDefaultColumnKeyMap(
    [
      { title: 'a', dataIndex: 'id', fixed: 'left' as const },
      { title: 'b', dataIndex: 'id' },
    ] as any[],
    { 'id-1': { show: false } },
  )

  assert.equal(map['id-0']!.fixed, 'left')
  assert.equal(map['id-1']!.show, false)
})

test('nested duplicate dataIndex keys include the parent key', () => {
  const map = buildDefaultColumnKeyMap([
    {
      title: 'group',
      key: 'group',
      fixed: 'left' as const,
      children: [
        { title: 'a', dataIndex: 'id', fixed: 'left' as const },
        { title: 'b', dataIndex: 'id' },
      ],
    },
  ] as any[])

  assert.deepEqual(Object.keys(map).sort(), ['group', 'group-id-0', 'group-id-1'])
  assert.equal(map['group']!.fixed, 'left')
  assert.equal(map['group-id-0']!.fixed, 'left')
  assert.equal(map['group-id-1']!.show, true)
})
