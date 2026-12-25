import assert from 'node:assert/strict'
import test from 'node:test'

import { normalizeSticky, resolveSticky } from '../src/utils/resolveSticky'
import type { StickyEnv, StickyInput } from '../src/utils/resolveSticky'

const env = (over: Partial<StickyEnv> = {}): StickyEnv => ({
  hasScrollY: false,
  hasFullScreen: false,
  isEmpty: false,
  hasBottomPagination: true,
  headerHeight: 40,
  paginationHeight: 55,
  scrollBarHeight: 15,
  ...over,
})

const input = (over: Partial<StickyInput> = {}): StickyInput => ({
  sticky: true,
  summaryPosition: 'bottom',
  ...over,
})

test('sticky:true 与 undefined 等价，四开关全开', () => {
  for (const sticky of [true, undefined]) {
    const n = normalizeSticky({ sticky })
    assert.equal(n.header, true)
    assert.equal(n.summary, true)
    assert.equal(n.pagination, true)
    assert.equal(n.scrollbar, true)
    assert.equal(n.offsetTop, 0)
    assert.equal(n.offsetBottom, 0)
  }
})

test('sticky:false 关闭全部吸附层', () => {
  const n = normalizeSticky({ sticky: false })
  assert.equal(n.header, false)
  assert.equal(n.summary, false)
  assert.equal(n.pagination, false)
  assert.equal(n.scrollbar, false)
  const r = resolveSticky(input({ sticky: false }), env())
  assert.equal(r.header.enabled, false)
  assert.equal(r.topSummary.enabled, false)
  assert.equal(r.bottomSummary.enabled, false)
  assert.equal(r.scrollbar.enabled, false)
  assert.equal(r.pagination.enabled, false)
})

test('布尔与对象严格等价', () => {
  assert.deepEqual(normalizeSticky({ sticky: true }), normalizeSticky({ sticky: {} }))
  assert.deepEqual(normalizeSticky({ sticky: false }), {
    offsetTop: 0,
    offsetBottom: 0,
    header: false,
    summary: false,
    pagination: false,
    scrollbar: false,
  })
})

test('实例显式值 > 全局 > 默认，实例 false 可覆盖全局开启', () => {
  assert.equal(normalizeSticky({ globalSticky: { offsetTop: 50 } }).offsetTop, 50)
  assert.equal(
    normalizeSticky({ sticky: { offsetTop: 1 }, globalSticky: { offsetTop: 50 } }).offsetTop,
    1,
  )
  assert.equal(
    normalizeSticky({ sticky: false, globalSticky: true }).header,
    false,
  )
  assert.equal(
    normalizeSticky({ sticky: true, globalSticky: false }).pagination,
    true,
  )
})

test('总结栏位置由 summaryPosition 决定，与 sticky.summary 正交', () => {
  const top = resolveSticky(input({ summaryPosition: 'top' }), env())
  assert.equal(top.topSummary.enabled, true)
  assert.equal(top.topSummary.top, 40)
  assert.equal(top.bottomSummary.enabled, false)

  const bottom = resolveSticky(input({ summaryPosition: 'bottom' }), env())
  assert.equal(bottom.topSummary.enabled, false)
  assert.equal(bottom.bottomSummary.enabled, true)
  assert.equal(bottom.bottomSummary.bottom, 70)

  const none = resolveSticky(input({ summaryPosition: undefined }), env())
  assert.equal(none.topSummary.enabled, false)
  assert.equal(none.bottomSummary.enabled, false)

  const off = resolveSticky(input({ sticky: { summary: false } }), env())
  assert.equal(off.topSummary.enabled, false)
  assert.equal(off.bottomSummary.enabled, false)
})

test('顶部栈偏移逐级叠加', () => {
  const r = resolveSticky(input({ sticky: { offsetTop: 64 }, summaryPosition: 'top' }), env())
  assert.equal(r.header.top, 64)
  assert.equal(r.topSummary.top, 104)
})

test('表头关闭时顶部总结栏不叠加表头高', () => {
  const r = resolveSticky(
    input({ sticky: { offsetTop: 64, header: false }, summaryPosition: 'top' }),
    env(),
  )
  assert.equal(r.header.enabled, false)
  assert.equal(r.topSummary.top, 64)
})

test('底部栈偏移逐级叠加', () => {
  const r = resolveSticky(input({ sticky: { offsetBottom: 10 } }), env())
  assert.equal(r.pagination.bottom, 10)
  assert.equal(r.scrollbar.bottom, 65)
  assert.equal(r.bottomSummary.bottom, 80)
})

test('分页关闭时底部栈不含分页高度', () => {
  const r = resolveSticky(input({ sticky: { pagination: false } }), env())
  assert.equal(r.pagination.enabled, false)
  assert.equal(r.scrollbar.bottom, 0)
  assert.equal(r.bottomSummary.bottom, 15)
})

test('分页置顶时底部栈不含分页高度且分页不吸底', () => {
  const r = resolveSticky(input(), env({ hasBottomPagination: false }))
  assert.equal(r.pagination.enabled, false)
  assert.equal(r.scrollbar.bottom, 0)
  assert.equal(r.bottomSummary.bottom, 15)
})

test('scrollbar 关闭时底部总结栏不叠加滚动条高', () => {
  const r = resolveSticky(input({ sticky: { scrollbar: false } }), env())
  assert.equal(r.scrollbar.enabled, false)
  assert.equal(r.bottomSummary.bottom, 55)
})

test('表体内部纵向滚动时整个 sticky 失效', () => {
  const r = resolveSticky(input(), env({ hasScrollY: true }))
  assert.equal(r.header.enabled, false)
  assert.equal(r.topSummary.enabled, false)
  assert.equal(r.bottomSummary.enabled, false)
  assert.equal(r.scrollbar.enabled, false)
  assert.equal(r.pagination.enabled, false)
})

test('全屏时用户偏移归零但栈高仍叠加，元素仍吸附', () => {
  const r = resolveSticky(
    input({ sticky: { offsetTop: 64, offsetBottom: 20 } }),
    env({ hasFullScreen: true }),
  )
  assert.equal(r.header.enabled, true)
  assert.equal(r.header.top, 0)
  assert.equal(r.pagination.bottom, 0)
  assert.equal(r.scrollbar.bottom, 55)
  assert.equal(r.bottomSummary.bottom, 70)
})

test('空数据时底部总结栏不吸附', () => {
  const r = resolveSticky(input(), env({ isEmpty: true }))
  assert.equal(r.bottomSummary.enabled, false)
})
