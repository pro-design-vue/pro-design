import assert from 'node:assert/strict'
import test from 'node:test'

import { getColumnEditable, getTableEditable } from '../src/utils/editable'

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
