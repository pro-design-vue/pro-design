import assert from 'node:assert/strict'
import test from 'node:test'

import { getColumnDisabled, getEditErrorDisplay, isColumnRequired } from '../src/utils/editable'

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

test('getColumnDisabled supports boolean, function, and unset', () => {
  const context = { value: 'x', record: { locked: true }, recordIndexs: [0], column: {} } as any
  assert.equal(getColumnDisabled(undefined, context), undefined)
  assert.equal(getColumnDisabled({}, context), undefined)
  assert.equal(getColumnDisabled({ disabled: true }, context), true)
  assert.equal(getColumnDisabled({ disabled: false }, context), false)
  assert.equal(getColumnDisabled({ disabled: ({ record }) => !!record.locked }, context), true)
  assert.equal(
    getColumnDisabled(
      { disabled: ({ record }) => !!record.locked },
      { ...context, record: { locked: false } },
    ),
    false,
  )
})
