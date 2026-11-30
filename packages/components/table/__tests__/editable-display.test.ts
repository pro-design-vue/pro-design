import assert from 'node:assert/strict'
import test from 'node:test'

import { getEditErrorDisplay, isColumnRequired } from '../src/utils/editable'

test('getEditErrorDisplay resolves column, table, global, then default', () => {
  assert.equal(getEditErrorDisplay(undefined, undefined, undefined), 'inline')
  assert.equal(getEditErrorDisplay(undefined, undefined, 'focused'), 'focused')
  assert.equal(getEditErrorDisplay(undefined, 'inline', 'focused'), 'inline')
  assert.equal(getEditErrorDisplay({ editErrorDisplay: 'focused' }, 'inline', 'focused'), 'focused')
})

test('isColumnRequired supports explicit required and static rules', () => {
  assert.equal(isColumnRequired({ editable: true }), false)
  assert.equal(isColumnRequired({ editable: { required: true } }), true)
  assert.equal(
    isColumnRequired({ editable: { required: false, rules: [{ required: true }] } }),
    false,
  )
  assert.equal(isColumnRequired({ editable: { rules: [{ required: true }] } }), true)
  assert.equal(isColumnRequired({ editable: { rules: () => [{ required: true }] } }), false)
})
