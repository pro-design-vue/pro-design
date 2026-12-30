import assert from 'node:assert/strict'
import test from 'node:test'

import { getTableSliceEndIndex, getVirtualSliceLimit } from '../src/utils/virtual'

test('getVirtualSliceLimit does not cap the visible range by default', () => {
  assert.equal(getVirtualSliceLimit({}, 0, 5000), 5001)
})

test('getVirtualSliceLimit respects a custom cap', () => {
  assert.equal(getVirtualSliceLimit({ virtualMaxCount: 500 }, 100, 1000), 600)
})

test('getVirtualSliceLimit never exceeds the visible range', () => {
  assert.equal(getVirtualSliceLimit({ virtualMaxCount: 5000 }, 10, 20), 21)
})

test('getVirtualSliceLimit guards against invalid caps', () => {
  assert.equal(getVirtualSliceLimit({ virtualMaxCount: 0 }, 10, 100), 11)
})

test('getTableSliceEndIndex keeps the full range for non-virtual tables', () => {
  assert.equal(getTableSliceEndIndex({ virtual: false, virtualMaxCount: 10 }, 0, 5000), 5001)
})

test('getTableSliceEndIndex applies the cap for virtual tables', () => {
  assert.equal(getTableSliceEndIndex({ virtual: true, virtualMaxCount: 10 }, 5, 5000), 15)
})
