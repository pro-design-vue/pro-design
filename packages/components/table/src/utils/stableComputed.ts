/*
 * @Description: 引用稳定化的 computed
 */
import { computed, type ComputedRef } from 'vue'

/**
 * 浅比较：仅比较第一层的键与值（值用 `===`）。
 * 数组按长度 + 逐项比较；普通对象按键集合 + 逐键比较。
 */
function shallowEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false

  const aIsArray = Array.isArray(a)
  if (aIsArray !== Array.isArray(b)) return false

  if (aIsArray) {
    const arrA = a as unknown[]
    const arrB = b as unknown[]
    if (arrA.length !== arrB.length) return false
    for (let i = 0; i < arrA.length; i++) {
      if (arrA[i] !== arrB[i]) return false
    }
    return true
  }

  const keysA = Object.keys(a as object)
  const keysB = Object.keys(b as object)
  if (keysA.length !== keysB.length) return false
  for (const key of keysA) {
    if (
      !Object.prototype.hasOwnProperty.call(b, key) ||
      (a as Record<string, unknown>)[key] !== (b as Record<string, unknown>)[key]
    ) {
      return false
    }
  }
  return true
}

/**
 * `computed` 的引用稳定化包装。
 *
 * 为什么需要它：虚拟滚动时上游每帧都会整体替换 shallowRef
 * （`allCellProps`、`hasMultiRowSpanInfo`、`centerRowColumnsMap`、`data`、`pos` …），
 * 于是依赖它们的 computed 每帧都要重新求值，并返回一个**内容相同但引用全新**的对象。
 * Vue 的 computed 只在「值发生变化」时才通知下游，而对象字面量每次都不等，
 * 结果就是整行 / 整格被判定为需要重渲染 —— 而 `BodyTextCell` 是函数式组件
 * （没有实例、没有缓存），一旦重渲染就要把几百行渲染逻辑完整跑一遍。
 *
 * 这里做一层浅比较记忆化：内容没变就复用上一次的对象引用，
 * 让 computed 的 `hasChanged` 判定为 false，从而整条子树跳过更新。
 *
 * 注意：只适用于「第一层能反映全部语义」的值（样式对象、class 对象、列数组等）。
 * 深层嵌套结构的变更不会被感知，这类场景请继续使用普通 computed。
 */
export function stableComputed<T>(getter: () => T): ComputedRef<T> {
  let lastValue: T
  let hasLast = false
  return computed<T>(() => {
    const next = getter()
    if (hasLast && shallowEqual(lastValue, next)) {
      return lastValue
    }
    lastValue = next
    hasLast = true
    return next
  })
}

export { shallowEqual }
