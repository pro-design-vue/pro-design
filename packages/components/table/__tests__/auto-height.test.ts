import assert from 'node:assert/strict'
import test from 'node:test'

import { computeAutoTableHeight } from '../src/utils/autoHeight'

test('自动高度等于视口扣除表格顶部与后续兄弟元素占用', () => {
  assert.equal(
    computeAutoTableHeight({ viewportHeight: 800, rootTop: 309, belowRootHeight: 54 }),
    437,
  )
})

test('总结栏增高不直接扣减表格高度，由 root 内表体吸收', () => {
  // 单行/多行总结栏都在 root 内，root 之后的分页与滚动条高度不变
  const metrics = { viewportHeight: 800, rootTop: 315, belowRootHeight: 54 }
  assert.equal(computeAutoTableHeight(metrics), 431)
})

test('分页与横向滚动条显隐反映在 belowRootHeight 中', () => {
  assert.equal(
    computeAutoTableHeight({ viewportHeight: 800, rootTop: 247, belowRootHeight: 69 }),
    484,
  )
  assert.equal(
    computeAutoTableHeight({ viewportHeight: 800, rootTop: 247, belowRootHeight: 15 }),
    538,
  )
})

test('视口缩小或上方表单展开时同步缩小表格高度', () => {
  assert.equal(
    computeAutoTableHeight({ viewportHeight: 600, rootTop: 315, belowRootHeight: 54 }),
    231,
  )
  assert.equal(
    computeAutoTableHeight({ viewportHeight: 800, rootTop: 415, belowRootHeight: 54 }),
    331,
  )
})

test('可用高度为负时兜底为 0', () => {
  assert.equal(
    computeAutoTableHeight({ viewportHeight: 300, rootTop: 315, belowRootHeight: 54 }),
    0,
  )
})
