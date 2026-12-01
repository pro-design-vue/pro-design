import assert from 'node:assert/strict'
import test from 'node:test'

import { toggleRowSelectionByClick } from '../src/utils/rowSelection'

test('toggleRowSelectionByClick uses checkbox semantics', () => {
  assert.deepEqual(toggleRowSelectionByClick({ selectedKeys: [], rowKey: 1 }), {
    changed: true,
    keys: [1],
    selected: true,
  })
  assert.deepEqual(
    toggleRowSelectionByClick({ selectedKeys: [1, 2], rowKey: 1, type: 'checkbox' }),
    { changed: true, keys: [2], selected: false },
  )
  assert.deepEqual(toggleRowSelectionByClick({ selectedKeys: [1], rowKey: 1 }), {
    changed: true,
    keys: [],
    selected: false,
  })
})

test('toggleRowSelectionByClick uses radio semantics', () => {
  assert.deepEqual(toggleRowSelectionByClick({ selectedKeys: [1], rowKey: 2, type: 'radio' }), {
    changed: true,
    keys: [2],
    selected: true,
  })
  assert.deepEqual(toggleRowSelectionByClick({ selectedKeys: [1], rowKey: 1, type: 'radio' }), {
    changed: false,
    keys: [1],
    selected: true,
  })
  assert.deepEqual(
    toggleRowSelectionByClick({
      selectedKeys: [1],
      rowKey: 1,
      type: 'radio',
      allowCancelRadio: true,
    }),
    { changed: true, keys: [], selected: false },
  )
})

test('toggleRowSelectionByClick respects disabled rows', () => {
  assert.deepEqual(toggleRowSelectionByClick({ selectedKeys: [], rowKey: 1, disabled: true }), {
    changed: false,
    keys: [],
    selected: false,
  })
})
