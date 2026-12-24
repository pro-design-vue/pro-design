import type { TableStickyConfig } from '../components/interface'

export interface StickyInput {
  sticky?: boolean | TableStickyConfig
  /** 全局默认，优先级低于实例 */
  globalSticky?: boolean | TableStickyConfig
}

export interface NormalizedSticky {
  container?: TableStickyConfig['container']
  offsetTop: number
  offsetBottom: number
  header: boolean
  topSummary: boolean
  bottomSummary: boolean
  pagination: boolean
  paginationOffset: number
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
  summaryHeight: number
  viewportHeight: number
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

/** spec 4.1：底部栈高超过可视高 50% 即逐层降级 */
const STICKY_DEGRADE_RATIO = 0.5

/** undefined 视为默认开启；对象形式视为开启 */
const enabledOf = (v: boolean | { offset?: number } | undefined): boolean =>
  v === undefined ? true : v !== false

const asConfig = (v: boolean | TableStickyConfig | undefined): TableStickyConfig =>
  typeof v === 'object' && v !== null ? v : {}

const offsetOf = (v: boolean | { offset?: number } | undefined): number | undefined => {
  if (typeof v !== 'object' || v === null) return undefined
  return v.offset
}

/** 归一化。优先级：实例 > 全局配置 > 默认值 */
export const normalizeSticky = (input: StickyInput): NormalizedSticky => {
  const raw = input.sticky ?? input.globalSticky
  const inst = asConfig(input.sticky)
  const glob = asConfig(input.globalSticky)
  // sticky:false 只关表头栈，分页与滚动条保持各自开关
  const headerStack = raw !== false
  const paginationRaw = inst.pagination ?? glob.pagination
  const scrollbarRaw = inst.scrollbar ?? glob.scrollbar

  return {
    container: inst.container ?? glob.container,
    offsetTop: inst.offsetTop ?? glob.offsetTop ?? 0,
    offsetBottom: inst.offsetBottom ?? glob.offsetBottom ?? 0,
    header: headerStack && (inst.header ?? glob.header ?? true),
    topSummary: headerStack && (inst.topSummary ?? glob.topSummary ?? true),
    bottomSummary: headerStack && (inst.bottomSummary ?? glob.bottomSummary ?? true),
    pagination: enabledOf(paginationRaw),
    paginationOffset: offsetOf(paginationRaw) ?? 0,
    scrollbar: enabledOf(scrollbarRaw),
  }
}

/**
 * 小视口降级：底部栈总高超过可视高 50% 时自上而下逐层放弃吸底。
 * 先 bottomSummary，再 scrollbar，pagination 保底。每放弃一层重算，够用即停。
 */
export const degradeBottomStack = (
  layers: { pagination: number; scrollbar: number; bottomSummary: number },
  viewportHeight: number,
): { pagination: boolean; scrollbar: boolean; bottomSummary: boolean } => {
  const keep = { pagination: true, scrollbar: true, bottomSummary: true }
  // 视口高未知（SSR / 尚未测量）时不降级
  if (viewportHeight <= 0) return keep
  const limit = viewportHeight * STICKY_DEGRADE_RATIO
  const total = () =>
    (keep.pagination ? layers.pagination : 0) +
    (keep.scrollbar ? layers.scrollbar : 0) +
    (keep.bottomSummary ? layers.bottomSummary : 0)
  if (total() <= limit) return keep
  keep.bottomSummary = false
  if (total() <= limit) return keep
  keep.scrollbar = false
  return keep
}

/** 五元素偏移叠加，用户不再手工计算 */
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
  const paginationStack = paginationOn ? env.paginationHeight + n.paginationOffset : 0
  const bottomSummaryOn = n.bottomSummary && !env.isEmpty

  const degrade = degradeBottomStack(
    {
      pagination: paginationOn ? env.paginationHeight : 0,
      scrollbar: n.scrollbar ? env.scrollBarHeight : 0,
      bottomSummary: bottomSummaryOn ? env.summaryHeight : 0,
    },
    zero ? 0 : env.viewportHeight,
  )

  return {
    header: { enabled: n.header, top: topBase, bottom: 0 },
    topSummary: {
      enabled: n.topSummary,
      top: topBase + (n.header ? env.headerHeight : 0),
      bottom: 0,
    },
    pagination: {
      // 必须用 paginationOn：分页置顶时不参与底部吸附
      enabled: paginationOn && degrade.pagination,
      top: 0,
      bottom: bottomBase + n.paginationOffset,
    },
    scrollbar: {
      enabled: n.scrollbar && degrade.scrollbar,
      top: 0,
      bottom: bottomBase + paginationStack,
    },
    bottomSummary: {
      enabled: bottomSummaryOn && degrade.bottomSummary,
      top: 0,
      bottom: bottomBase + paginationStack + (n.scrollbar ? env.scrollBarHeight : 0),
    },
  }
}

/**
 * 沿祖先链找第一个阻断 sticky 的 overflow 值，返回下标，-1 表示无阻断。
 * DOM 遍历留在组件侧，此处只做纯判定以便单测。
 */
export const findStickyBlockerIndex = (overflows: readonly string[]): number =>
  overflows.findIndex((v) => v === 'hidden' || v === 'clip')
