/**
 * 性能基准工具。
 *
 * 约定（与 `__tests__/perf/filter.perf.test.ts`、`sorter.perf.test.ts` 保持一致）：
 * 预算按本地实测值的数倍放宽，只用于拦截**数量级退化**，不作为精确基准；
 * 同时输出实测耗时，便于人工对比优化前后。
 */
import assert from 'node:assert/strict'

export interface BenchResult {
  label: string
  runs: number
  avgMs: number
  minMs: number
  maxMs: number
  totalMs: number
}

export interface BenchOptions {
  /** 预热轮数（触发 JIT、填满缓存） */
  warmup?: number
  /** 计时轮数 */
  runs?: number
  /** 每轮之前的准备工作（不计入耗时） */
  beforeEach?: () => void
  /** 每轮之后的收尾工作（不计入耗时） */
  afterEach?: () => void
}

/** 多次运行取均值/最小值，返回可断言的统计结果 */
export function bench<T>(
  label: string,
  fn: () => T,
  options: BenchOptions = {},
): BenchResult & {
  last: T
} {
  const warmup = options.warmup ?? 2
  const runs = options.runs ?? 3

  for (let i = 0; i < warmup; i++) {
    options.beforeEach?.()
    fn()
    options.afterEach?.()
  }

  const samples: number[] = []
  let last!: T
  for (let i = 0; i < runs; i++) {
    options.beforeEach?.()
    const start = performance.now()
    last = fn()
    samples.push(performance.now() - start)
    options.afterEach?.()
  }

  const totalMs = samples.reduce((sum, ms) => sum + ms, 0)
  return {
    label,
    runs,
    totalMs,
    avgMs: totalMs / samples.length,
    minMs: Math.min(...samples),
    maxMs: Math.max(...samples),
    last,
  }
}

export function fmtMs(ms: number): string {
  return `${ms.toFixed(2)}ms`
}

/**
 * 断言耗时低于预算，并打印实测值。
 * 使用 `minMs`（最好情况）判定，避免 CI 机器抖动导致偶发失败。
 */
export function assertWithinBudget(
  tag: string,
  result: BenchResult,
  budgetMs: number,
  extra = '',
): void {
  const detail = `${extra ? ` ${extra}` : ''}`.trim()
  console.log(
    `[${tag}] ${result.label}: avg ${fmtMs(result.avgMs)} / min ${fmtMs(result.minMs)} / max ${fmtMs(
      result.maxMs,
    )} (${result.runs} runs)${detail ? ` ${detail}` : ''}`,
  )
  assert.ok(
    result.minMs < budgetMs,
    `${result.label} 最快一轮 ${fmtMs(result.minMs)} 超出预算 ${budgetMs}ms`,
  )
}

/** 命名调用计数器：用于断言「某段昂贵逻辑被调用了多少次」 */
export function createCounter() {
  const counts = new Map<string, number>()
  return {
    hit(name: string, times = 1) {
      counts.set(name, (counts.get(name) ?? 0) + times)
    },
    get(name: string) {
      return counts.get(name) ?? 0
    },
    reset() {
      counts.clear()
    },
    snapshot() {
      return Object.fromEntries(counts)
    },
  }
}

export type Counter = ReturnType<typeof createCounter>

/** 全局计数器，供被替换的实现（如 valueType 归一化）在测试中上报调用次数 */
export const globalCounter = createCounter()
