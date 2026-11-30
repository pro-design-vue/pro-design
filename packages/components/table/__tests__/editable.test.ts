import assert from 'node:assert/strict'
import test from 'node:test'

import {
  getColumnDefaultEdit,
  getColumnEditable,
  getTableEditable,
  withFullWidthStyle,
} from '../src/utils/editable'

test('getColumnEditable expands the boolean shorthand', () => {
  assert.deepEqual(getColumnEditable(true), {})
  assert.equal(getColumnEditable(false), undefined)
})

test('getColumnEditable keeps an object config', () => {
  const config = { component: 'input', trigger: 'dblclick' as const }

  assert.equal(getColumnEditable(config), config)
})

test('getTableEditable applies defaults to the boolean shorthand', () => {
  assert.deepEqual(getTableEditable(true), {
    mode: 'cell',
    trigger: 'click',
    applyOnSave: true,
    onlyOne: false,
    editKeys: [],
  })
  assert.equal(getTableEditable(false), undefined)
})

test('getTableEditable keeps defaultEditKeys when editKeys is absent', () => {
  const result = getTableEditable({ defaultEditKeys: [1] })

  assert.deepEqual(result?.editKeys, [1])
})

test('getTableEditable fills missing fields of an object config', () => {
  const config = { mode: 'row' as const, editKeys: [1] }
  const result = getTableEditable(config)
  assert.ok(result)

  assert.equal(result.mode, 'row')
  assert.deepEqual(result.editKeys, [1])
  assert.equal(result.trigger, 'click')
  assert.equal(result.applyOnSave, true)
})

test('withFullWidthStyle defaults editor width to 100%', () => {
  assert.deepEqual(withFullWidthStyle(), { style: { width: '100%' } })
})

test('withFullWidthStyle merges object styles', () => {
  assert.deepEqual(withFullWidthStyle({ placeholder: '姓名', style: { color: 'red' } }), {
    placeholder: '姓名',
    style: { width: '100%', color: 'red' },
  })
})

test('getColumnDefaultEdit supports boolean and function forms', () => {
  const context = {
    value: '',
    record: { id: 1 },
    recordIndexs: [0],
    column: { dataIndex: 'name' },
    updateValue: () => {},
  }

  assert.equal(getColumnDefaultEdit({ defaultEdit: true }, context), true)
  assert.equal(getColumnDefaultEdit({ defaultEdit: false }, context), false)
  assert.equal(
    getColumnDefaultEdit({ defaultEdit: (ctx) => ctx.record.id === 1 }, context),
    true,
  )
  assert.equal(
    getColumnDefaultEdit({ defaultEdit: (ctx) => ctx.record.id === 2 }, context),
    false,
  )
})

test('getTableEditable trims initial edit keys when onlyOne is enabled', () => {
  const result = getTableEditable({ onlyOne: true, defaultEditKeys: [1, 2, 3] })

  assert.equal(result?.onlyOne, true)
  assert.deepEqual(result?.editKeys, [1])
})
