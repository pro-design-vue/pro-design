import assert from 'node:assert/strict'
import test from 'node:test'

import { getVirtualSliceLimit } from '../src/utils/virtual'

test('getVirtualSliceLimit keeps the default 2000 row cap', () => {
  assert.equal(getVirtualSliceLimit({}, 0, 5000), 2000)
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
