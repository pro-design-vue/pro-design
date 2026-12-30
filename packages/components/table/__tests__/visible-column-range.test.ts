import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { getVisibleColumnRange } from '../src/utils/visibleColumnRange'

describe('getVisibleColumnRange 横向 ±1 列缓冲', () => {
  const lefts = [0, 100, 200, 300, 400]

  it('按视口范围返回列切片，左右各多 1 列缓冲', () => {
    assert.deepEqual(getVisibleColumnRange(lefts, 150, 200), [0, 4])
  })

  it('起始与末尾钳制到合法索引', () => {
    assert.deepEqual(getVisibleColumnRange(lefts, 0, 200), [0, 3])
    assert.deepEqual(getVisibleColumnRange(lefts, 400, 200), [3, 4])
  })

  it('空列与超宽视口边界', () => {
    assert.deepEqual(getVisibleColumnRange([], 0, 200), [0, -1])
    assert.deepEqual(getVisibleColumnRange(lefts, 0, 10000), [0, 4])
  })
})
