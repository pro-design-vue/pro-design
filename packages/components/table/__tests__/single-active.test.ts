import assert from 'node:assert/strict'
import test from 'node:test'

import { collectOtherEditingCells } from '../src/utils/editable'

test('collectOtherEditingCells excludes the activated cell', () => {
  const cells = {
    '1_name': { rowKey: 1, columnKey: 'name', validateEdit: async () => true as const },
    '1_age': { rowKey: 1, columnKey: 'age', validateEdit: async () => true as const },
    '2_name': { rowKey: 2, columnKey: 'name', validateEdit: async () => true as const },
  }

  const others = collectOtherEditingCells(cells, '1_name')

  assert.equal(others.length, 2)
  assert.deepEqual(
    others.map((cell) => [cell.rowKey, cell.columnKey]),
    [
      [1, 'age'],
      [2, 'name'],
    ],
  )
})

test('collectOtherEditingCells returns all cells when activation key is absent', () => {
  const cells = {
    '1_name': { rowKey: 1, columnKey: 'name' },
    '1_age': { rowKey: 1, columnKey: 'age' },
  }

  assert.equal(collectOtherEditingCells(cells, '9_name').length, 2)
})

test('collectOtherEditingCells returns empty for a single editing cell', () => {
  const cells = { '1_name': { rowKey: 1, columnKey: 'name' } }

  assert.deepEqual(collectOtherEditingCells(cells, '1_name'), [])
})
