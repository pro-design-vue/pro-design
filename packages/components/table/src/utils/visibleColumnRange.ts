/**
 * 横向列可见窗口：按「列索引 ±1 列」缓冲，而非固定像素缓冲。
 * 返回闭区间 [startIndex, endIndex]。
 */
export function getVisibleColumnRange(
  lefts: number[],
  scrollLeft: number,
  viewWidth: number,
): [number, number] {
  const len = lefts.length
  if (len === 0) return [0, -1]

  // 返回最后一个 left <= pos 的列索引；若 pos 小于首列 left 则返回 -1
  const bound = (pos: number) => {
    let low = 0
    let high = len - 1
    let result = -1
    for (; low <= high;) {
      const mid = (low + high) >> 1
      if (lefts[mid]! <= pos) {
        result = mid
        low = mid + 1
      } else {
        high = mid - 1
      }
    }
    return result
  }

  const start = Math.max(bound(scrollLeft) - 1, 0)
  const end = Math.min(bound(scrollLeft + viewWidth) + 1, len - 1)
  return [start, end]
}
