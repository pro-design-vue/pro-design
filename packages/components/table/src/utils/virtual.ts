export function getVirtualSliceLimit(
  props: { virtualMaxCount?: number },
  startIndex: number,
  endIndex: number,
): number {
  const maxCount = Math.max(1, Math.floor(props.virtualMaxCount ?? 2000))
  return Math.min(startIndex + maxCount, endIndex + 1)
}

export function getTableSliceEndIndex(
  props: { virtual?: boolean; virtualMaxCount?: number },
  startIndex: number,
  endIndex: number,
): number {
  return props.virtual ? getVirtualSliceLimit(props, startIndex, endIndex) : endIndex + 1
}
