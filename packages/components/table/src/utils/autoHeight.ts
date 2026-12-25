/*
 * 自动高度纯计算：表格 root（表头 + 表体 + 总结栏）占据剩余视口高度。
 */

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
