import type { BottomSticky, TableStickyConfig } from '../components/interface'

export interface StickyInput {
  sticky?: boolean | TableStickyConfig
  /** @deprecated 旧分页吸底 */
  paginationSticky?: boolean | BottomSticky
  /** @deprecated 旧横向滚动条吸底 */
  horizontalScrollSticky?: boolean | BottomSticky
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

const off: StickyLayer = { enabled: false, top: 0, bottom: 0 }

/**
 * undefined 视为默认开启；对象形式视为开启。
 * 必须接受 BottomSticky：scrollbar 收窄为 boolean 后，scrollbarRaw 的类型是
 * boolean | BottomSticky | undefined，而 BottomSticky 只有 offsetBottom 没有 offset，
 * 若签名只写 { offset?: number } 会触发 TS 弱类型检查报错。
 */
const enabledOf = (v: boolean | { offset?: number } | BottomSticky | undefined): boolean =>
  v === undefined ? true : v !== false

const asConfig = (v: boolean | TableStickyConfig | undefined): TableStickyConfig =>
  typeof v === 'object' && v !== null ? v : {}

/**
 * 同时兼容新形态 { offset } 与旧形态 BottomSticky { offsetBottom }。
 * 必须两种都读：paginationRaw 可能来自新 cfg.pagination，也可能来自旧 paginationSticky，
 * 只读 offset 会让旧 offsetBottom 静默失效。
 */
const offsetOf = (v: boolean | { offset?: number } | BottomSticky | undefined): number => {
  if (typeof v !== 'object' || v === null) return 0
  return (v as { offset?: number }).offset ?? (v as BottomSticky).offsetBottom ?? 0
}

/** 新旧 API 归一化。优先级：新字段 > 旧字段 > 全局配置 > 默认值 */
export const normalizeSticky = (input: StickyInput): NormalizedSticky => {
  const raw = input.sticky ?? input.globalSticky
  const cfg = asConfig(raw)
  // sticky:false 只关表头栈，分页与滚动条保持各自开关，避免破坏存量用法
  const headerStack = raw !== false
  const paginationRaw = cfg.pagination ?? input.paginationSticky
  const scrollbarRaw = cfg.scrollbar ?? input.horizontalScrollSticky

  return {
    container: cfg.container,
    offsetTop: cfg.offsetTop ?? cfg.offsetHeader ?? 0,
    offsetBottom: cfg.offsetBottom ?? offsetOf(input.horizontalScrollSticky),
    header: headerStack && (cfg.header ?? true),
    topSummary: headerStack && (cfg.topSummary ?? true),
    bottomSummary: headerStack && (cfg.bottomSummary ?? true),
    pagination: enabledOf(paginationRaw),
    paginationOffset: offsetOf(paginationRaw),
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
  const limit = viewportHeight * 0.5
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
