export function getVirtualSliceLimit(
  props: { virtualMaxCount?: number },
  startIndex: number,
  endIndex: number,
): number {
  // 默认不再对可见窗口施加硬上限；仅显式配置 virtualMaxCount 时限制。
  const maxCount =
    props.virtualMaxCount === undefined ? Infinity : Math.max(1, Math.floor(props.virtualMaxCount))
  return Math.min(startIndex + maxCount, endIndex + 1)
}

export function getTableSliceEndIndex(
  props: { virtual?: boolean; virtualMaxCount?: number },
  startIndex: number,
  endIndex: number,
): number {
  return props.virtual ? getVirtualSliceLimit(props, startIndex, endIndex) : endIndex + 1
}
