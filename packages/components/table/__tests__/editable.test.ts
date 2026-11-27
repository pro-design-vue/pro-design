import assert from 'node:assert/strict'
import test from 'node:test'

import { normalizeColumnEditable, normalizeTableEditable } from '../src/utils/editable'

test('normalizeColumnEditable prefers the existing edit config', () => {
  const edit = { component: 'input' }
  const result = normalizeColumnEditable({ edit, editable: { component: 'select' } })

  assert.equal(result, edit)
})

test('normalizeColumnEditable accepts editable as an alias', () => {
  const editable = { component: 'select' }

  assert.equal(normalizeColumnEditable({ editable }), editable)
})

test('normalizeTableEditable maps boolean shorthand', () => {
  assert.deepEqual(normalizeTableEditable(true), { type: 'multiple' })
  assert.equal(normalizeTableEditable(false), undefined)
})

test('normalizeTableEditable preserves object config', () => {
  const config = { type: 'single' as const, editableKeys: [1] }

  assert.equal(normalizeTableEditable(config), config)
})
