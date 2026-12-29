/*
 * 自动高度纯计算：表格 root（表头 + 表体 + 总结栏）占据剩余视口高度。
 */
import type { Scroll } from '../components/interface'

export interface AutoHeightMetrics {
  /** 可用视口高度，通常为 window.innerHeight */
  viewportHeight: number
  /** root 顶部距视口（全屏 fixed 态）或距文档顶部（常规文档流）的距离 */
  rootTop: number
  /** root 之后所有兄弟元素占用的高度：横向滚动条、footer、分页及其间距 */
  belowRootHeight: number
}

export const computeAutoTableHeight = ({
  viewportHeight,
  rootTop,
  belowRootHeight,
}: AutoHeightMetrics): number => Math.max(0, viewportHeight - rootTop - belowRootHeight)

export interface CoreHeightConstraints {
  scroll?: Scroll
  maxHeight?: number | string
  autoFillHeight: boolean
}

/**
 * auto-height / 全屏态由运行时高度计算接管，需解除静态的 maxHeight 与 scroll.y 约束，
 * 否则全屏后实际高度会被旧约束截断、底部留白；scroll.x 等非高度配置须保留。
 */
export const resolveCoreHeightConstraints = ({
  scroll,
  maxHeight,
  autoFillHeight,
}: CoreHeightConstraints): { scroll?: Scroll; maxHeight?: number | string } => {
  if (!autoFillHeight) return { scroll, maxHeight }
  const { y: _y, ...rest } = scroll || {}
  return {
    scroll: Object.keys(rest).length ? (rest as Scroll) : undefined,
    maxHeight: undefined,
  }
}
