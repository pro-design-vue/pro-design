/**
 * 悬浮自定义滚动条 thumb 的几何计算：与平台无关，Mac/Win 共用同一套映射。
 * 轨道长度 = clientSize，可滚动区间 = scrollSize - clientSize。
 */
export const MIN_THUMB_SIZE = 24

export function getThumbGeometry(
  scrollSize: number,
  clientSize: number,
  scroll: number,
  minThumb = MIN_THUMB_SIZE,
): { size: number; offset: number } {
  if (clientSize <= 0 || scrollSize <= clientSize) {
    return { size: 0, offset: 0 }
  }
  const size = Math.max(minThumb, Math.min(clientSize, (clientSize / scrollSize) * clientSize))
  const maxScroll = scrollSize - clientSize
  const maxOffset = Math.max(0, clientSize - size)
  const ratio = Math.max(0, Math.min(1, scroll / maxScroll))
  return { size, offset: ratio * maxOffset }
}

export function getThumbScrollFromDrag(
  delta: number,
  scrollSize: number,
  clientSize: number,
  thumbSize: number,
  startScroll: number,
): number {
  const maxScroll = scrollSize - clientSize
  const draggable = Math.max(1, clientSize - thumbSize)
  const next = startScroll + (delta * maxScroll) / draggable
  return Math.max(0, Math.min(maxScroll, next))
}
