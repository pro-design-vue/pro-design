import assert from 'node:assert/strict'
import test from 'node:test'

import { getEditErrorDisplay, isColumnRequired } from '../src/utils/editable'

test('getEditErrorDisplay resolves column, table, global, then default', () => {
  assert.equal(getEditErrorDisplay(undefined, undefined, undefined), 'tooltip')
  assert.equal(getEditErrorDisplay(undefined, undefined, 'tooltip'), 'tooltip')
  assert.equal(getEditErrorDisplay(undefined, 'inline', 'tooltip'), 'inline')
  assert.equal(getEditErrorDisplay({ editErrorDisplay: 'tooltip' }, 'inline', 'tooltip'), 'tooltip')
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
