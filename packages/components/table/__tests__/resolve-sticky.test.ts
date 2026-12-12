import assert from 'node:assert/strict'
import test from 'node:test'

import {
  normalizeSticky,
  resolveSticky,
  degradeBottomStack,
  findStickyBlockerIndex,
} from '../src/utils/resolveSticky'
import type { StickyEnv } from '../src/utils/resolveSticky'

const env = (over: Partial<StickyEnv> = {}): StickyEnv => ({
  hasScrollY: false,
  hasFullScreen: false,
  isEmpty: false,
  hasBottomPagination: true,
  headerHeight: 40,
  paginationHeight: 55,
  scrollBarHeight: 15,
  summaryHeight: 47,
  viewportHeight: 1000,
  ...over,
})

test('sticky:true 展开为五元素全开', () => {
  const n = normalizeSticky({ sticky: true })
  assert.equal(n.header, true)
  assert.equal(n.topSummary, true)
  assert.equal(n.bottomSummary, true)
  assert.equal(n.pagination, true)
  assert.equal(n.scrollbar, true)
  assert.equal(n.offsetTop, 0)
})

test('sticky:false 只关表头栈，分页与滚动条仍吸底', () => {
  const n = normalizeSticky({ sticky: false })
  assert.equal(n.header, false)
  assert.equal(n.topSummary, false)
  assert.equal(n.bottomSummary, false)
  assert.equal(n.pagination, true)
  assert.equal(n.scrollbar, true)
})

test('新字段优先于旧字段', () => {
  const n = normalizeSticky({
    sticky: { offsetTop: 10, offsetHeader: 99, pagination: false },
    paginationSticky: true,
  })
  assert.equal(n.offsetTop, 10)
  assert.equal(n.pagination, false)
})

test('旧 offsetHeader 作为 offsetTop 别名', () => {
  assert.equal(normalizeSticky({ sticky: { offsetHeader: 64 } }).offsetTop, 64)
})

test('旧 paginationSticky.offsetBottom 映射为 paginationOffset', () => {
  const n = normalizeSticky({ sticky: true, paginationSticky: { offsetBottom: 20 } })
  assert.equal(n.pagination, true)
  assert.equal(n.paginationOffset, 20)
})

test('旧 horizontalScrollSticky.offsetBottom 映射为 offsetBottom', () => {
  const n = normalizeSticky({ sticky: true, horizontalScrollSticky: { offsetBottom: 30 } })
  assert.equal(n.offsetBottom, 30)
})

test('全局配置低于实例配置', () => {
  assert.equal(normalizeSticky({ globalSticky: { offsetTop: 50 } }).offsetTop, 50)
  assert.equal(
    normalizeSticky({ sticky: { offsetTop: 1 }, globalSticky: { offsetTop: 50 } }).offsetTop,
    1,
  )
})

test('顶部栈偏移逐级叠加', () => {
  const r = resolveSticky({ sticky: { offsetTop: 64 } }, env())
  assert.equal(r.header.top, 64)
  assert.equal(r.topSummary.top, 104)
})

test('表头关闭时顶部总结栏不叠加表头高', () => {
  const r = resolveSticky({ sticky: { offsetTop: 64, header: false } }, env())
  assert.equal(r.header.enabled, false)
  assert.equal(r.topSummary.top, 64)
})

test('底部栈偏移逐级叠加', () => {
  const r = resolveSticky({ sticky: { offsetBottom: 10 } }, env())
  assert.equal(r.pagination.bottom, 10)
  assert.equal(r.scrollbar.bottom, 65)
  assert.equal(r.bottomSummary.bottom, 80)
})

test('分页关闭时底部栈不含分页高度', () => {
  const r = resolveSticky({ sticky: { pagination: false } }, env())
  assert.equal(r.pagination.enabled, false)
  assert.equal(r.scrollbar.bottom, 0)
  assert.equal(r.bottomSummary.bottom, 15)
})

test('分页置顶时底部栈不含分页高度且分页不吸底', () => {
  const r = resolveSticky({ sticky: true }, env({ hasBottomPagination: false }))
  assert.equal(r.pagination.enabled, false)
  assert.equal(r.scrollbar.bottom, 0)
  assert.equal(r.bottomSummary.bottom, 15)
})

test('固定表头时整个 sticky 失效', () => {
  const r = resolveSticky({ sticky: true }, env({ hasScrollY: true }))
  assert.equal(r.header.enabled, false)
  assert.equal(r.topSummary.enabled, false)
  assert.equal(r.bottomSummary.enabled, false)
  assert.equal(r.scrollbar.enabled, false)
  assert.equal(r.pagination.enabled, false)
})

test('全屏时用户偏移归零但栈高仍叠加，元素仍吸附', () => {
  const r = resolveSticky(
    { sticky: { offsetTop: 64, offsetBottom: 20 } },
    env({ hasFullScreen: true }),
  )
  assert.equal(r.header.enabled, true)
  assert.equal(r.header.top, 0)
  assert.equal(r.pagination.bottom, 0)
  // 归零的是用户偏移，不是栈高：分页 55 + 滚动条 15 仍须叠加，否则三层会重叠
  assert.equal(r.scrollbar.bottom, 55)
  assert.equal(r.bottomSummary.bottom, 70)
})

test('空数据时底部总结栏不吸附', () => {
  const r = resolveSticky({ sticky: true }, env({ isEmpty: true }))
  assert.equal(r.bottomSummary.enabled, false)
})

test('栈高未超阈值时不降级', () => {
  const r = resolveSticky({ sticky: true }, env({ viewportHeight: 1000 }))
  assert.equal(r.bottomSummary.enabled, true)
  assert.equal(r.scrollbar.enabled, true)
  assert.equal(r.pagination.enabled, true)
})

test('栈高超阈值时先放弃底部总结栏', () => {
  // 栈高 55+15+47=117，视口 220 的一半 110，超阈值；放弃 bottomSummary 后剩 70 <= 110 即停
  const r = resolveSticky({ sticky: true }, env({ viewportHeight: 220 }))
  assert.equal(r.bottomSummary.enabled, false)
  assert.equal(r.scrollbar.enabled, true)
  assert.equal(r.pagination.enabled, true)
})

test('视口极小时继续放弃滚动条，分页保底', () => {
  // 视口 100 的一半 50；放弃 bottomSummary 后 70 > 50，再放弃 scrollbar 剩 55 > 50，分页保底
  const r = resolveSticky({ sticky: true }, env({ viewportHeight: 100 }))
  assert.equal(r.bottomSummary.enabled, false)
  assert.equal(r.scrollbar.enabled, false)
  assert.equal(r.pagination.enabled, true)
})

test('视口高为 0 时不降级', () => {
  assert.deepEqual(degradeBottomStack({ pagination: 55, scrollbar: 15, bottomSummary: 47 }, 0), {
    pagination: true,
    scrollbar: true,
    bottomSummary: true,
  })
})

test('全屏时不触发降级', () => {
  const r = resolveSticky({ sticky: true }, env({ viewportHeight: 100, hasFullScreen: true }))
  assert.equal(r.bottomSummary.enabled, true)
})

test('祖先链 overflow 阻断判定', () => {
  assert.equal(findStickyBlockerIndex(['visible', 'auto', 'hidden']), 2)
  assert.equal(findStickyBlockerIndex(['auto', 'clip']), 1)
  assert.equal(findStickyBlockerIndex(['visible', 'auto', 'scroll']), -1)
  assert.equal(findStickyBlockerIndex([]), -1)
})

test('新 API pagination 对象形态的 offset 生效', () => {
  // 守住 offsetOf 的新字段分支：只读旧 offsetBottom 也能让其他用例全绿
  const n = normalizeSticky({ sticky: { pagination: { offset: 12 } } })
  assert.equal(n.pagination, true)
  assert.equal(n.paginationOffset, 12)
  const r = resolveSticky({ sticky: { pagination: { offset: 12 } } }, env())
  assert.equal(r.pagination.bottom, 12)
  assert.equal(r.scrollbar.bottom, 67)
})

test('offsetBottom 与 paginationOffset 叠加', () => {
  const r = resolveSticky({ sticky: { offsetBottom: 10, pagination: { offset: 12 } } }, env())
  assert.equal(r.pagination.bottom, 22)
  assert.equal(r.scrollbar.bottom, 77)
  assert.equal(r.bottomSummary.bottom, 92)
})

test('scrollbar 关闭时底部总结栏不叠加滚动条高', () => {
  const viaNew = resolveSticky({ sticky: { scrollbar: false } }, env())
  assert.equal(viaNew.scrollbar.enabled, false)
  assert.equal(viaNew.bottomSummary.bottom, 55)
  const viaLegacy = resolveSticky({ sticky: true, horizontalScrollSticky: false }, env())
  assert.equal(viaLegacy.scrollbar.enabled, false)
  assert.equal(viaLegacy.bottomSummary.bottom, 55)
})

test('降级阈值恰好相等时不降级', () => {
  // 栈高 55+15+47=117，视口 234 的一半正好 117，<= 判定应保持全开
  const r = resolveSticky({ sticky: true }, env({ viewportHeight: 234 }))
  assert.equal(r.bottomSummary.enabled, true)
  assert.equal(r.scrollbar.enabled, true)
  assert.equal(r.pagination.enabled, true)
})

test('全局新字段不得压过实例旧 prop', () => {
  // spec 7：新字段 > 旧字段 > 全局配置。实例显式写了旧 prop 就该赢过全局默认，
  // 迁移期正是「全局用新 API、个别表格仍写旧 prop」的场景
  const n = normalizeSticky({
    globalSticky: { pagination: false, scrollbar: false },
    paginationSticky: true,
    horizontalScrollSticky: true,
  })
  assert.equal(n.pagination, true)
  assert.equal(n.scrollbar, true)
})
