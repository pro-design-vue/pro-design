import assert from 'node:assert/strict'
import test from 'node:test'

import { insertRecord } from '../src/utils/editable'

test('insertRecord appends a cloned record to the data source', () => {
  const source = [{ id: 1 }, { id: 2 }]
  const record = { id: 3, name: '新用户' }

  const result = insertRecord(source, record, 'bottom')

  assert.deepEqual(result, [{ id: 1 }, { id: 2 }, { id: 3, name: '新用户' }])
  assert.equal(result[2], record)
  assert.deepEqual(source, [{ id: 1 }, { id: 2 }])
})

test('insertRecord prepends a cloned record when position is top', () => {
  const result = insertRecord([{ id: 1 }], { id: 2 }, 'top')
  assert.deepEqual(result, [{ id: 2 }, { id: 1 }])
})
