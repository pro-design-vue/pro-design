/**
 * 树状数组（Fenwick Tree）：以 O(log n) 维护行高前缀和、增量更新与位置二分。
 */
export default class FenwickTree {
  private values: number[]
  private tree: number[]
  private highestBit: number

  constructor(values: number[] = []) {
    this.values = values.slice()
    const size = this.values.length
    this.tree = new Array(size + 1).fill(0)
    this.highestBit = 1
    while (this.highestBit << 1 <= size) this.highestBit <<= 1
    for (let i = 0; i < size; i++) this.addInternal(i, this.values[i]!)
  }

  get size(): number {
    return this.values.length
  }

  get(index: number): number {
    return this.values[index] ?? 0
  }

  add(index: number, delta: number): void {
    if (delta === 0) return
    this.values[index] = (this.values[index] ?? 0) + delta
    this.addInternal(index, delta)
  }

  private addInternal(index: number, delta: number): void {
    for (let i = index + 1; i < this.tree.length; i += i & -i) {
      this.tree[i]! += delta
    }
  }

  /** 前 count 项（[0, count)）的高度之和 */
  prefixSum(count: number): number {
    let sum = 0
    for (let i = Math.min(count, this.values.length); i > 0; i -= i & -i) {
      sum += this.tree[i]!
    }
    return sum
  }

  total(): number {
    return this.prefixSum(this.values.length)
  }

  /** 返回满足 prefixSum(index) <= pos 的最大行索引，用于滚动位置定位 */
  getBound(pos: number): number {
    const size = this.values.length
    if (size === 0) return 0
    let index = 0
    let sum = 0
    for (let bit = this.highestBit; bit > 0; bit >>= 1) {
      const next = index + bit
      if (next <= size && sum + this.tree[next]! <= pos) {
        index = next
        sum += this.tree[next]!
      }
    }
    return Math.min(index, size - 1)
  }
}
