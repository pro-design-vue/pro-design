import type { SummaryPosition, TableStickyConfig } from '../components/interface'

export interface StickyInput {
  sticky?: boolean | TableStickyConfig
  /** 全局默认，优先级低于实例 */
  globalSticky?: boolean | TableStickyConfig
  /** 总结栏位置：'top' 吸顶、'bottom' 吸底，不设置时总结栏常驻表体底部 */
  summaryPosition?: SummaryPosition
}

export interface NormalizedSticky {
  offsetTop: number
  offsetBottom: number
  header: boolean
  summary: boolean
  pagination: boolean
  scrollbar: boolean
}

export interface StickyEnv {
  hasScrollY: boolean
  hasFullScreen: boolean
  isEmpty: boolean
  hasBottomPagination: boolean
  headerHeight: number
  paginationHeight: number
  scrollBarHeight: number
}

export interface StickyLayer {
  enabled: boolean
  top: number
  bottom: number
}

export interface ResolvedSticky {
  header: StickyLayer
  topSummary: StickyLayer
  bottomSummary: StickyLayer
  scrollbar: StickyLayer
  pagination: StickyLayer
}

/** hasScrollY 早退时五层共用同一引用，冻结以防调用方误改污染其他层 */
const off: StickyLayer = Object.freeze({ enabled: false, top: 0, bottom: 0 })

const asConfig = (v: boolean | TableStickyConfig | undefined): TableStickyConfig =>
  typeof v === 'object' && v !== null ? v : {}

/**
 * 归一化。sticky:false 全关，sticky:true / undefined 全开，布尔与对象严格等价。
 * 单层开关遵循「实例 > 全局 > 默认」，实例显式 false 可覆盖全局开启。
 */
export const normalizeSticky = (input: StickyInput): NormalizedSticky => {
  const raw = input.sticky !== undefined ? input.sticky : input.globalSticky
  const enabled = raw !== false
  const inst = asConfig(input.sticky)
  const glob = asConfig(input.globalSticky)

  return {
    offsetTop: inst.offsetTop ?? glob.offsetTop ?? 0,
    offsetBottom: inst.offsetBottom ?? glob.offsetBottom ?? 0,
    header: enabled && (inst.header ?? glob.header ?? true),
    summary: enabled && (inst.summary ?? glob.summary ?? true),
    pagination: enabled && (inst.pagination ?? glob.pagination ?? true),
    scrollbar: enabled && (inst.scrollbar ?? glob.scrollbar ?? true),
  }
}

/**
 * 五层偏移自动叠加，用户只需给两个方向基准偏移。
 * 总结栏位置由 summaryPosition 决定、是否吸附由 sticky.summary 决定，两者正交。
 */
export const resolveSticky = (input: StickyInput, env: StickyEnv): ResolvedSticky => {
  const n = normalizeSticky(input)
  // 表体内部纵向滚动时表头已常驻，页面级吸附会让表头脱离表体
  if (env.hasScrollY) {
    return { header: off, topSummary: off, bottomSummary: off, scrollbar: off, pagination: off }
  }

  const zero = env.hasFullScreen
  const topBase = zero ? 0 : n.offsetTop
  const bottomBase = zero ? 0 : n.offsetBottom

  const paginationOn = n.pagination && env.hasBottomPagination
  const paginationStack = paginationOn ? env.paginationHeight : 0
  const summaryTop = input.summaryPosition === 'top' && n.summary
  const summaryBottom = input.summaryPosition === 'bottom' && n.summary && !env.isEmpty

  return {
    header: { enabled: n.header, top: topBase, bottom: 0 },
    topSummary: {
      enabled: summaryTop,
      top: topBase + (n.header ? env.headerHeight : 0),
      bottom: 0,
    },
    pagination: {
      enabled: paginationOn,
      top: 0,
      bottom: bottomBase,
    },
    scrollbar: {
      enabled: n.scrollbar,
      top: 0,
      bottom: bottomBase + paginationStack,
    },
    bottomSummary: {
      enabled: summaryBottom,
      top: 0,
      bottom: bottomBase + paginationStack + (n.scrollbar ? env.scrollBarHeight : 0),
    },
  }
}
