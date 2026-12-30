import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import FenwickTree from '../src/utils/fenwickTree'

describe('FenwickTree 前缀和索引', () => {
  it('prefixSum 返回前 count 项高度之和', () => {
    const ft = new FenwickTree([10, 20, 30, 40])
    assert.equal(ft.prefixSum(0), 0)
    assert.equal(ft.prefixSum(1), 10)
    assert.equal(ft.prefixSum(2), 30)
    assert.equal(ft.prefixSum(4), 100)
    assert.equal(ft.total(), 100)
  })

  it('add 增量更新高度并同步前缀和', () => {
    const ft = new FenwickTree([10, 20, 30, 40])
    ft.add(1, 5)
    assert.equal(ft.get(1), 25)
    assert.equal(ft.prefixSum(2), 35)
    assert.equal(ft.prefixSum(4), 105)
    ft.add(1, -5)
    assert.equal(ft.prefixSum(4), 100)
  })

  it('getBound 找到累高不超过目标位置的最大行索引', () => {
    const ft = new FenwickTree([10, 20, 30, 40])
    assert.equal(ft.getBound(0), 0)
    assert.equal(ft.getBound(9), 0)
    assert.equal(ft.getBound(10), 1)
    assert.equal(ft.getBound(29), 1)
    assert.equal(ft.getBound(30), 2)
    assert.equal(ft.getBound(99), 3)
    assert.equal(ft.getBound(1000), 3)
  })

  it('空树与单个元素边界', () => {
    const empty = new FenwickTree([])
    assert.equal(empty.total(), 0)
    assert.equal(empty.getBound(0), 0)
    const single = new FenwickTree([55])
    assert.equal(single.getBound(54), 0)
    assert.equal(single.getBound(55), 0)
    assert.equal(single.total(), 55)
  })
})
