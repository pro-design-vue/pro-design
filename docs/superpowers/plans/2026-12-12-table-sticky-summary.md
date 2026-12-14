# ProTable 吸附 API 收敛与总结栏声明式配置 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把割裂的三个吸附 prop 收敛为单一 `sticky` 对象，为总结栏提供「列级 / 表格级 / 插槽」三入口声明式配置，并修掉 `align` 失效与 sum 静默少算两个既有缺陷。

**Architecture:** 新增 `resolveSticky.ts` / `resolveSummary.ts` 两个纯函数模块作为唯一计算源，组件只消费结果，消除 Header / Body / XScroll 各自算偏移的耦合。声明式配置渲染为现有 `SummaryRow` + `SummaryCell` 组件树，复用既有布局链路，不重写布局。

**Tech Stack:** Vue 3、TypeScript、less、`node:test` + `node:assert/strict`（纯函数单测，不挂 DOM）、`tsx` 跑测试、`@vueuse/core` 的 `useResizeObserver`。

**设计依据:** `docs/superpowers/specs/2026-12-12-table-sticky-summary-design.md`

---

## 仓库约定（动手前必读）

1. **提交 scope 白名单**：`commitlint` 只允许 `components` / `utils` / `docs` / `play` / `theme-chalk`，**没有 `table`**。源码提交一律用 `components`，message 用英文。
2. **钩子会自动改文件**：`lefthook` 跑 `prettier --write` + `eslint --fix` 但未配 `stage_fixed`，格式化结果留在工作区。每个提交后都要查残留并 `--amend` 纳入。
3. **zsh 不做单词分割**：多文件必须用数组 `F=(a b c)` 再 `git add $F`。
4. **测试命令**：全量 `pnpm test:unit`；单文件 `pnpm tsx --test <file>`。
5. **`devWarning(valid, component, message)`**：`valid` 为 `true` 时**不**告警。位于 `table/src/utils/devWarning.ts`。
6. **禁改**：`useColumns.ts` / `fixUtil.ts` / `HeaderCell.vue` / `HeaderExtraCell.vue` / `supportSticky.ts` 里的 `StickyOffsets` 是**固定列左右偏移**，与页面级吸附无关。
7. **已核实的事实**：`FinallyColumnType.columnIndex: number` 已声明（`interface.ts:868`）；`useColumns.ts:334` 对 `hidden` 列 `break`，故 `allColumns` 只含可见列；`Ref` / `VNode` 已在 `interface.ts:3` 导入；`Row.vue` **不会**自动剔除被 colSpan 覆盖的格子，剔除必须在纯函数里做。

---

## File Structure

| 文件 | 职责 |
|---|---|
| `table/src/components/interface.ts` | 用户配置类型与 props 声明 |
| `table/src/utils/resolveSticky.ts` | 纯函数：归一化、五元素偏移叠加、降级判定、container 阻断判定 |
| `table/src/utils/resolveSummary.ts` | 纯函数：三入口择一、定位解析、列级收集与 colSpan 剔除、聚合、格式化 |
| `table/__tests__/resolve-sticky.test.ts` | sticky 单测 |
| `table/__tests__/resolve-summary.test.ts` | summary 单测 |
| `.../InteralTable.vue` | 消费计算源；三入口择一后生成组件树 |
| `.../Header/Header.vue`、`.../AutoHeightHeader/Header.vue` | 只读算好的 `top` |
| `.../Body/Body.vue` | 顶/底总结栏偏移取自计算源；渲染组件树 |
| `.../Scrollbar/XScroll.tsx` | 只读算好的 `bottom` |
| `.../Summary/Cell.vue` | `align` 落地、聚合走纯函数、index 边界修正 |
| `.../context/TableContext.ts` | 上下文类型更新 |
| `config-provider/src/typing.ts` | 修 `summaryFixed` 窄化，补全局默认 |
| `theme-chalk/src/table/table.less` | 吸附态层级 |

路径前缀均为 `packages/components/`。两个纯函数模块是 decomposition 核心：把计算从渲染剥离，使逻辑可在无 DOM 测试栈验证。

---

## Task 1: 用户配置类型

**Files:**
- Modify: `packages/components/table/src/components/interface.ts`（`HeaderSticky` L91-98、`SummaryFixed` L201、`sticky` prop L293-296、`summaryFixed` prop L436-439、`ColumnType` 尾部 L852）

只加类型不改行为。`Ref` / `VNode` 已导入，无需新增 import。

- [ ] **Step 1: 扩展 sticky 类型**

把 L91-98 两个 interface 替换为：

```ts
export interface HeaderSticky {
  /** @deprecated 使用 `sticky.offsetTop` */
  offsetHeader?: number
  topSummary?: boolean
}

export interface BottomSticky {
  offsetBottom?: number
}

/** 页面级吸附统一配置，统管表头、顶/底总结栏、分页、横向滚动条 */
export interface TableStickyConfig {
  /** 声明滚动容器，仅用于校验祖先链可滚动性，不改变定位实现 */
  container?:
    | string
    | HTMLElement
    | Ref<HTMLElement | undefined>
    | (() => HTMLElement | undefined)
  /** 顶部基准偏移，默认 0 */
  offsetTop?: number
  /** 底部基准偏移，默认 0 */
  offsetBottom?: number
  /** 表头吸顶，默认 true */
  header?: boolean
  /** 顶部总结栏跟随表头吸顶，默认 true */
  topSummary?: boolean
  /** 底部总结栏吸底，默认 true */
  bottomSummary?: boolean
  /** 分页吸底，默认 true */
  pagination?: boolean | { offset?: number }
  /** 横向滚动条吸底，默认 true。位置由分页栈推导，故不支持独立偏移 */
  scrollbar?: boolean
  /** @deprecated 使用 `offsetTop` */
  offsetHeader?: number
}
```

- [ ] **Step 2: 新增总结栏类型**

在 `export type SummaryFixed = boolean | 'top' | 'bottom'`（L201）之后插入：

```ts
/** 仓库内无 VueNode 类型，用 vue 的 VNode 联合原始值 */
export type SummaryContent = VNode | string | number
export type SummaryMethod = 'sum' | 'avg' | 'count' | 'max' | 'min'
export type SummaryPosition = 'top' | 'bottom'

export interface SummaryCtx {
  column: FinallyColumnType
  /** 已按 method 算好的聚合值 */
  total: number
  /** 当前页数据 */
  data: DefaultRecordType[]
}

/** 表格级总结栏单元格配置 */
export interface TableSummaryCellConfig {
  /** 定位优先级 1 */
  columnKey?: Key
  /** 定位优先级 2 */
  dataIndex?: DataIndex
  /** 定位优先级 3。是可见列序号，列隐藏/排序后会错位，推荐 dataIndex */
  index?: number
  colSpan?: number
  align?: AlignType
  text?: SummaryContent
  /** 聚合方式，默认 sum */
  method?: SummaryMethod
  value?: (ctx: SummaryCtx) => number | string
  /** 自定义渲染，优先级最高 */
  render?: (ctx: SummaryCtx) => SummaryContent
  precision?: number
  prefix?: string
  suffix?: string
}

/** 表格级总结栏行配置 */
export interface TableSummaryConfig {
  key?: Key
  cells: TableSummaryCellConfig[]
}

/** 列级配置：定位由列自身决定，故不含定位字段。仅支持单行 */
export type TableColumnSummaryConfig = Omit<
  TableSummaryCellConfig,
  'columnKey' | 'dataIndex' | 'index'
>
```

- [ ] **Step 3: ColumnType 加 summary**

在 `ColumnType` 的 `children?: ColumnType<RecordType>[]`（L852）之前插入：

```ts
  /**
   * @name 列级总结栏配置，仅支持单行。
   * `true` 等价 `{ method: 'sum' }`，聚合取本列 dataIndex。
   * 与表格级 `summary`、`#summary` 插槽互斥，优先级：插槽 > 表格 prop > 列级。
   */
  summary?: boolean | TableColumnSummaryConfig
```

- [ ] **Step 4: 扩展 props**

`sticky` prop（L293-296）的类型改为 `PropType<boolean | TableStickyConfig>`，`default: true` 保持不变。

在 `summaryFixed` prop（L436-439）之后插入两个新 prop，并给 `summaryFixed` 原地加 `/** @deprecated 使用 `summaryPosition` */`（不要重复声明该 prop）：

```ts
  /** 总结栏在表体内的位置 */
  summaryPosition: {
    type: String as PropType<SummaryPosition>,
    default: undefined,
  },
  /** 表格级总结栏声明式配置，数组元素恒为行对象 */
  summary: {
    type: [Object, Array] as PropType<TableSummaryConfig | TableSummaryConfig[]>,
    default: undefined,
  },
```

再给 `paginationSticky`（L491）加 `/** @deprecated 使用 `sticky.pagination` */`、`horizontalScrollSticky`（L495）加 `/** @deprecated 使用 `sticky.scrollbar` */`。

- [ ] **Step 5: 类型检查**

Run: `pnpm typecheck:web`
Expected: 通过。`TableStickyConfig` 比 `HeaderSticky` 宽且保留了 `offsetHeader`，消费方暂不改也不报错。若报不兼容，检查是否误删 `offsetHeader`。

- [ ] **Step 6: 提交**

```bash
cd /Users/shen/Desktop/pro-design/pro-design-vue
F=(packages/components/table/src/components/interface.ts)
git add $F && git commit -m "feat(components): add unified sticky and summary config types"
if [ -n "$(git status --porcelain -- $F)" ]; then git add $F && git commit --amend --no-edit; fi
git --no-pager status --porcelain -- $F
```

---

## Task 2: resolveSticky 纯函数

**Files:**
- Create: `packages/components/table/src/utils/resolveSticky.ts`
- Test: `packages/components/table/__tests__/resolve-sticky.test.ts`

**关键兼容约束（spec 3.1）**：`sticky: false` 只关 `header` / `topSummary` / `bottomSummary`，**不影响** `pagination` / `scrollbar`。旧 API 里这两者由独立 prop 控制且默认 `true`，连带关闭会让所有写了 `sticky: false` 的存量表格失去分页吸底。

- [ ] **Step 1: 写失败的测试**

Create `packages/components/table/__tests__/resolve-sticky.test.ts`：

```ts
import assert from 'node:assert/strict'
import test from 'node:test'

import {
  normalizeSticky,
  resolveSticky,
  degradeBottomStack,
  findStickyBlockerIndex,
} from '../src/utils/resolveSticky'
import type { StickyEnv } from '../src/utils/resolveSticky'

const env = (over: Partial<StickyEnv> = {}): StickyEnv => ({
  hasScrollY: false,
  hasFullScreen: false,
  isEmpty: false,
  hasBottomPagination: true,
  headerHeight: 40,
  paginationHeight: 55,
  scrollBarHeight: 15,
  summaryHeight: 47,
  viewportHeight: 1000,
  ...over,
})

test('sticky:true 展开为五元素全开', () => {
  const n = normalizeSticky({ sticky: true })
  assert.equal(n.header, true)
  assert.equal(n.topSummary, true)
  assert.equal(n.bottomSummary, true)
  assert.equal(n.pagination, true)
  assert.equal(n.scrollbar, true)
  assert.equal(n.offsetTop, 0)
})

test('sticky:false 只关表头栈，分页与滚动条仍吸底', () => {
  const n = normalizeSticky({ sticky: false })
  assert.equal(n.header, false)
  assert.equal(n.topSummary, false)
  assert.equal(n.bottomSummary, false)
  assert.equal(n.pagination, true)
  assert.equal(n.scrollbar, true)
})

test('新字段优先于旧字段', () => {
  const n = normalizeSticky({
    sticky: { offsetTop: 10, offsetHeader: 99, pagination: false },
    paginationSticky: true,
  })
  assert.equal(n.offsetTop, 10)
  assert.equal(n.pagination, false)
})

test('旧 offsetHeader 作为 offsetTop 别名', () => {
  assert.equal(normalizeSticky({ sticky: { offsetHeader: 64 } }).offsetTop, 64)
})

test('旧 paginationSticky.offsetBottom 映射为 paginationOffset', () => {
  const n = normalizeSticky({ sticky: true, paginationSticky: { offsetBottom: 20 } })
  assert.equal(n.pagination, true)
  assert.equal(n.paginationOffset, 20)
})

test('旧 horizontalScrollSticky.offsetBottom 映射为 offsetBottom', () => {
  const n = normalizeSticky({ sticky: true, horizontalScrollSticky: { offsetBottom: 30 } })
  assert.equal(n.offsetBottom, 30)
})

test('全局配置低于实例配置', () => {
  assert.equal(normalizeSticky({ globalSticky: { offsetTop: 50 } }).offsetTop, 50)
  assert.equal(
    normalizeSticky({ sticky: { offsetTop: 1 }, globalSticky: { offsetTop: 50 } }).offsetTop,
    1,
  )
})

test('顶部栈偏移逐级叠加', () => {
  const r = resolveSticky({ sticky: { offsetTop: 64 } }, env())
  assert.equal(r.header.top, 64)
  assert.equal(r.topSummary.top, 104)
})

test('表头关闭时顶部总结栏不叠加表头高', () => {
  const r = resolveSticky({ sticky: { offsetTop: 64, header: false } }, env())
  assert.equal(r.header.enabled, false)
  assert.equal(r.topSummary.top, 64)
})

test('底部栈偏移逐级叠加', () => {
  const r = resolveSticky({ sticky: { offsetBottom: 10 } }, env())
  assert.equal(r.pagination.bottom, 10)
  assert.equal(r.scrollbar.bottom, 65)
  assert.equal(r.bottomSummary.bottom, 80)
})

test('分页关闭时底部栈不含分页高度', () => {
  const r = resolveSticky({ sticky: { pagination: false } }, env())
  assert.equal(r.pagination.enabled, false)
  assert.equal(r.scrollbar.bottom, 0)
  assert.equal(r.bottomSummary.bottom, 15)
})

test('分页置顶时底部栈不含分页高度且分页不吸底', () => {
  const r = resolveSticky({ sticky: true }, env({ hasBottomPagination: false }))
  assert.equal(r.pagination.enabled, false)
  assert.equal(r.scrollbar.bottom, 0)
  assert.equal(r.bottomSummary.bottom, 15)
})

test('固定表头时整个 sticky 失效', () => {
  const r = resolveSticky({ sticky: true }, env({ hasScrollY: true }))
  assert.equal(r.header.enabled, false)
  assert.equal(r.topSummary.enabled, false)
  assert.equal(r.bottomSummary.enabled, false)
  assert.equal(r.scrollbar.enabled, false)
  assert.equal(r.pagination.enabled, false)
})

test('全屏时用户偏移归零但栈高仍叠加，元素仍吸附', () => {
  const r = resolveSticky(
    { sticky: { offsetTop: 64, offsetBottom: 20 } },
    env({ hasFullScreen: true }),
  )
  assert.equal(r.header.enabled, true)
  assert.equal(r.header.top, 0)
  assert.equal(r.pagination.bottom, 0)
  // 归零的是用户偏移，不是栈高：分页 55 + 滚动条 15 仍须叠加，否则三层会重叠
  assert.equal(r.scrollbar.bottom, 55)
  assert.equal(r.bottomSummary.bottom, 70)
})

test('空数据时底部总结栏不吸附', () => {
  const r = resolveSticky({ sticky: true }, env({ isEmpty: true }))
  assert.equal(r.bottomSummary.enabled, false)
})

test('栈高未超阈值时不降级', () => {
  const r = resolveSticky({ sticky: true }, env({ viewportHeight: 1000 }))
  assert.equal(r.bottomSummary.enabled, true)
  assert.equal(r.scrollbar.enabled, true)
  assert.equal(r.pagination.enabled, true)
})

test('栈高超阈值时先放弃底部总结栏', () => {
  // 栈高 55+15+47=117，视口 220 的一半 110，超阈值；放弃 bottomSummary 后剩 70 <= 110 即停
  const r = resolveSticky({ sticky: true }, env({ viewportHeight: 220 }))
  assert.equal(r.bottomSummary.enabled, false)
  assert.equal(r.scrollbar.enabled, true)
  assert.equal(r.pagination.enabled, true)
})

test('视口极小时继续放弃滚动条，分页保底', () => {
  // 视口 100 的一半 50；放弃 bottomSummary 后 70 > 50，再放弃 scrollbar 剩 55 > 50，分页保底
  const r = resolveSticky({ sticky: true }, env({ viewportHeight: 100 }))
  assert.equal(r.bottomSummary.enabled, false)
  assert.equal(r.scrollbar.enabled, false)
  assert.equal(r.pagination.enabled, true)
})

test('视口高为 0 时不降级', () => {
  assert.deepEqual(degradeBottomStack({ pagination: 55, scrollbar: 15, bottomSummary: 47 }, 0), {
    pagination: true,
    scrollbar: true,
    bottomSummary: true,
  })
})

test('全屏时不触发降级', () => {
  const r = resolveSticky({ sticky: true }, env({ viewportHeight: 100, hasFullScreen: true }))
  assert.equal(r.bottomSummary.enabled, true)
})

test('祖先链 overflow 阻断判定', () => {
  assert.equal(findStickyBlockerIndex(['visible', 'auto', 'hidden']), 2)
  assert.equal(findStickyBlockerIndex(['auto', 'clip']), 1)
  assert.equal(findStickyBlockerIndex(['visible', 'auto', 'scroll']), -1)
  assert.equal(findStickyBlockerIndex([]), -1)
})

test('新 API pagination 对象形态的 offset 生效', () => {
  // 守住 offsetOf 的新字段分支：只读旧 offsetBottom 也能让其他用例全绿
  const n = normalizeSticky({ sticky: { pagination: { offset: 12 } } })
  assert.equal(n.pagination, true)
  assert.equal(n.paginationOffset, 12)
  const r = resolveSticky({ sticky: { pagination: { offset: 12 } } }, env())
  assert.equal(r.pagination.bottom, 12)
  assert.equal(r.scrollbar.bottom, 67)
})

test('offsetBottom 与 paginationOffset 叠加', () => {
  const r = resolveSticky({ sticky: { offsetBottom: 10, pagination: { offset: 12 } } }, env())
  assert.equal(r.pagination.bottom, 22)
  assert.equal(r.scrollbar.bottom, 77)
  assert.equal(r.bottomSummary.bottom, 92)
})

test('scrollbar 关闭时底部总结栏不叠加滚动条高', () => {
  const viaNew = resolveSticky({ sticky: { scrollbar: false } }, env())
  assert.equal(viaNew.scrollbar.enabled, false)
  assert.equal(viaNew.bottomSummary.bottom, 55)
  const viaLegacy = resolveSticky({ sticky: true, horizontalScrollSticky: false }, env())
  assert.equal(viaLegacy.scrollbar.enabled, false)
  assert.equal(viaLegacy.bottomSummary.bottom, 55)
})

test('降级阈值恰好相等时不降级', () => {
  // 栈高 55+15+47=117，视口 234 的一半正好 117，<= 判定应保持全开
  const r = resolveSticky({ sticky: true }, env({ viewportHeight: 234 }))
  assert.equal(r.bottomSummary.enabled, true)
  assert.equal(r.scrollbar.enabled, true)
  assert.equal(r.pagination.enabled, true)
})

test('全局新字段不得压过实例旧 prop', () => {
  // spec 7：新字段 > 旧字段 > 全局配置。实例显式写了旧 prop 就该赢过全局默认，
  // 迁移期正是「全局用新 API、个别表格仍写旧 prop」的场景
  const n = normalizeSticky({
    globalSticky: { pagination: false, scrollbar: false },
    paginationSticky: true,
    horizontalScrollSticky: true,
  })
  assert.equal(n.pagination, true)
  assert.equal(n.scrollbar, true)
})
```

- [ ] **Step 2: 运行测试确认失败**

Run: `pnpm tsx --test packages/components/table/__tests__/resolve-sticky.test.ts`
Expected: FAIL，`Cannot find module '../src/utils/resolveSticky'`。

- [ ] **Step 3: 写实现**

Create `packages/components/table/src/utils/resolveSticky.ts`：

```ts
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

/** hasScrollY 早退时五层共用同一引用，冻结以防调用方误改污染其他层 */
const off: StickyLayer = Object.freeze({ enabled: false, top: 0, bottom: 0 })

/** spec 4.1：底部栈高超过可视高 50% 即逐层降级 */
const STICKY_DEGRADE_RATIO = 0.5

/**
 * undefined 视为默认开启；对象形式视为开启。
 * 必须接受 BottomSticky：scrollbar 收窄为 boolean 后，scrollbarRaw 的类型是
 * boolean | BottomSticky | undefined，而 BottomSticky 只有 offsetBottom 没有 offset，
 * 若签名只写 { offset?: number } 会触发 TS 弱类型检查报错。
 */
const enabledOf = (
  v: boolean | { offset?: number } | BottomSticky | undefined,
): boolean => (v === undefined ? true : v !== false)

const asConfig = (v: boolean | TableStickyConfig | undefined): TableStickyConfig =>
  typeof v === 'object' && v !== null ? v : {}

/**
 * 同时兼容新形态 { offset } 与旧形态 BottomSticky { offsetBottom }。
 * 必须两种都读：paginationRaw 可能来自新 cfg.pagination，也可能来自旧 paginationSticky，
 * 只读 offset 会让旧 offsetBottom 静默失效。
 * 返回 undefined 而非 0，以便调用方继续向全局配置回退。
 */
const offsetOf = (
  v: boolean | { offset?: number } | BottomSticky | undefined,
): number | undefined => {
  if (typeof v !== 'object' || v === null) return undefined
  return (v as { offset?: number }).offset ?? (v as BottomSticky).offsetBottom
}

/**
 * 新旧 API 归一化。优先级：实例新字段 > 实例旧 prop > 全局配置 > 默认值（spec 7）。
 * 实例与全局必须分开取值：若先折叠成一个 cfg，全局新字段会压过实例旧 prop，
 * 违反「实例优先于全局」——迁移期正是「全局用新 API、个别表格仍写旧 prop」的场景。
 */
export const normalizeSticky = (input: StickyInput): NormalizedSticky => {
  const raw = input.sticky ?? input.globalSticky
  const inst = asConfig(input.sticky)
  const glob = asConfig(input.globalSticky)
  // sticky:false 只关表头栈，分页与滚动条保持各自开关，避免破坏存量用法
  const headerStack = raw !== false
  const paginationRaw = inst.pagination ?? input.paginationSticky ?? glob.pagination
  const scrollbarRaw = inst.scrollbar ?? input.horizontalScrollSticky ?? glob.scrollbar

  return {
    container: inst.container ?? glob.container,
    offsetTop: inst.offsetTop ?? inst.offsetHeader ?? glob.offsetTop ?? glob.offsetHeader ?? 0,
    offsetBottom:
      inst.offsetBottom ?? offsetOf(input.horizontalScrollSticky) ?? glob.offsetBottom ?? 0,
    header: headerStack && (inst.header ?? glob.header ?? true),
    topSummary: headerStack && (inst.topSummary ?? glob.topSummary ?? true),
    bottomSummary: headerStack && (inst.bottomSummary ?? glob.bottomSummary ?? true),
    pagination: enabledOf(paginationRaw),
    paginationOffset: offsetOf(paginationRaw) ?? 0,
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
  const limit = viewportHeight * STICKY_DEGRADE_RATIO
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
```

- [ ] **Step 4: 运行测试确认通过**

Run: `pnpm tsx --test packages/components/table/__tests__/resolve-sticky.test.ts`
Expected: PASS，`# pass 26`、`# fail 0`。

若「视口极小时继续放弃滚动条」失败，检查 `degradeBottomStack` 是否误把 pagination 也放弃——pagination 必须保底。

- [ ] **Step 5: 提交**

```bash
cd /Users/shen/Desktop/pro-design/pro-design-vue
F=(packages/components/table/src/utils/resolveSticky.ts packages/components/table/__tests__/resolve-sticky.test.ts)
git add $F && git commit -m "feat(components): add sticky resolution pure functions"
if [ -n "$(git status --porcelain -- $F)" ]; then git add $F && git commit --amend --no-edit; fi
git --no-pager status --porcelain -- $F
```

---

## Task 3: sticky 接入计算源

**Files:**
- Modify: `packages/components/table/src/components/context/TableContext.ts`
- Modify: `packages/components/table/src/components/InteralTable.vue`
- Modify: `packages/components/table/src/components/Header/Header.vue`
- Modify: `packages/components/table/src/components/AutoHeightHeader/Header.vue`
- Modify: `packages/components/table/src/components/Scrollbar/XScroll.tsx`
- Modify: `packages/components/table/src/components/Body/Body.vue`

**策略**：`TableContextProps` **新增** `resolvedSticky` 字段，**保留**既有 `sticky` 字段不删，避免波及其他消费方。各组件改为从 context 读算好的值，因此模板调用点基本不用动。

**已重新核实的代码事实（行号为当前快照，以符号名为准）**：

- context 由 **`useProvideTable`**（`InteralTable.vue:833`）提供，**不存在 `provideTable`**。全仓仅此一处调用，新增必填字段不波及其他文件。
- `mergedSticky` 在 **L199**：`eagerComputed(() => (hasScrollY.value ? false : props.sticky))`。引用点只有 L850（provide）、L1032（return）、L1059/L1065（模板），**全部在 L661 之后**。
- **TDZ 风险**：`scrollBarSize`(L349)、`pageData`/`pos`(L415-427，来自 **`usePagination`** 解构)、`bottomPaginationHeight`(L661) 都定义在 L199 之后。`eagerComputed` 会立即求值，因此 **`resolvedSticky` 与 `mergedSticky` 必须整体移到 `bottomPaginationHeight`(L661) 之后**，且用惰性 `computed`。
- **`eagerComputed` 在本文件另有 8 处使用者，import 必须保留**，只删 `mergedSticky` 那一行。
- **`pos` 是对象**：`ComputedRef<{ top?: 'left' | 'right'; bottom?: 'left' | 'right' }>`。判断底部有无分页用 **`pos.value.bottom`**，不是 `pos.value === 'bottom'`。
- `InteralTable.vue` **未导入 `CSSProperties`**，需加进 L9 的 `import type { WatchStopHandle } from 'vue'`。
- `typing.ts` 既有 type import 用的是**包别名** `'@pro-design-vue/components/table/src/components/interface'`，把 `TableStickyConfig` 加进该既有 import 即可，不要新建相对路径 import。
- **`InteralTable.vue` 里没有任何总结栏高度变量**。`summaryHeight` 只存在于 `Body.vue:82`（`ref(0)`，由 L485 的 `handleResize` 写入）。必须新增 Body → InteralTable 的上报通道，见 Step 9。
- `Header.vue` 的 `counter` 仅用于 `hasFullScreen`（L36 定义、L62 使用），`AutoHeightHeader/Header.vue` 同理（L41、L77），移除后必须连带删 `useInjectContainer` import（L17、L15）。`XScroll.tsx` 的 `counter` **另有用途**（L120 `setScrollViewportHeight`），**必须保留**。
- 两个 Header 都已注入 `tableContext`（L35、L38）。
- `typing.ts` 的 table 配置**没有 `sticky` 字段**，本任务需先加，Task 10 再补全。

**两处不得丢失的既有行为**（原计划遗漏，会造成退化）：
1. `Header.vue` 的 `headerStyle` 带 `height: maxHeaderHeight`，`headerClass` 用的是本地 computed `showHeaderScrollbar.value`——重写时**都要保留**。
2. `XScroll.tsx` 的 `stickyStyle` 两个分支都返回 `marginTop: isApple ? scrollBarSize : 0`——**必须保留**，否则 Apple 平台滚动条布局错位。

- [ ] **Step 1: 上下文新增字段**

`TableContext.ts` 在 import 区加：

```ts
import type { ResolvedSticky } from '../../utils/resolveSticky'
```

在 `TableContextProps` 的 `sticky: ComputedRef<boolean | HeaderSticky>`（L72）之后插入：

```ts
  /** 页面级吸附唯一计算源，五个元素的启用状态与偏移都已算好 */
  resolvedSticky: ComputedRef<ResolvedSticky>
```

- [ ] **Step 2: InteralTable 建立计算源**

`InteralTable.vue` import 区加：

```ts
import { resolveSticky } from '../utils/resolveSticky'
```

**先删除 L199 的 `const mergedSticky = eagerComputed(...)` 整行**（`hasScrollY` L198 保留不动）。`eagerComputed` 另有 8 处使用者，**import 保留**。

然后**在 `const bottomPaginationHeight = ref(0)`（L661）之后、`bottomPaginationStyle` 之前**插入下面整段。**位置不能提前**：`scrollBarSize` / `pageData` / `pos` / `bottomPaginationHeight` 都在 L199 之后才定义，放在原处会 TDZ。

```ts
    // 底部总结栏高度，由 Body 上报（见 Step 9）。底部栈只含底部总结栏，
    // 不能用 Body 的 summaryHeight（顶/底共用同一个 ref）
    const bottomSummaryHeight = ref(0)
    // 可视高，Task 4 接入真实测量；为 0 时纯函数不降级
    const stickyViewportHeight = ref(0)

    const resolvedSticky = computed(() =>
      resolveSticky(
        {
          sticky: props.sticky,
          paginationSticky: props.paginationSticky,
          horizontalScrollSticky: props.horizontalScrollSticky,
          globalSticky: table?.value?.sticky,
        },
        {
          hasScrollY: !!hasScrollY.value,
          hasFullScreen: counter.hasFullScreen.value,
          isEmpty: !pageData.value?.length,
          hasBottomPagination: !!(props.pagination && pos.value.bottom),
          headerHeight: realHeaderHeight.value,
          paginationHeight: bottomPaginationHeight.value,
          scrollBarHeight: scrollBarSize.value,
          summaryHeight: bottomSummaryHeight.value,
          viewportHeight: stickyViewportHeight.value,
        },
      ),
    )

    // 对外仍只暴露布尔：Header 的 sticky prop 类型是 boolean | HeaderSticky，
    // context 的 sticky 字段类型不变，避免波及未改造的消费方
    const mergedSticky = computed(() => resolvedSticky.value.header.enabled)
```

注意 `mergedSticky` 由 `eagerComputed` 改为惰性 `computed`——它现在依赖后面才定义的响应式源，不能再立即求值。

- [ ] **Step 3: 分页偏移改读计算源**

把 `bottomPaginationStyle`（L662-677，紧跟 Step 2 插入的段）整体替换为：

```ts
    const bottomPaginationStyle = computed<CSSProperties>(() => {
      if (!props.pagination || !pos.value.bottom) return {}
      const layer = resolvedSticky.value.pagination
      if (!layer.enabled) return {}
      return {
        position: 'sticky',
        bottom: `${layer.bottom}px`,
        zIndex: 9,
      }
    })
```

`CSSProperties` 若未导入，加进既有的 `import type { ... } from 'vue'`。

**本步有两处有意的行为变更，不是回归，勿"修回去"**：
1. 旧代码在 `counter.hasFullScreen` 为真时直接返回 `{}`（全屏下分页不吸底）。新实现全屏下仍吸底、偏移归零，与表头在全屏下的既有行为一致，符合 spec 3.1。
2. 旧代码只判 `props.paginationSticky`，**没判分页位置**，分页置顶时也会给它加 `position: sticky`。新实现经 `paginationOn` 含 `hasBottomPagination`，顺带修掉这个既有缺陷。

- [ ] **Step 4: provide 新字段**

在 **`useProvideTable({...})`**（L833 起）的对象里，`sticky: mergedSticky`（L850）之后加一行：

```ts
      resolvedSticky,
```

全仓只有这一处 `useProvideTable` 调用，不需要补其他 provide 点。

- [ ] **Step 5: 补全局配置类型并做类型检查**

`table?.value?.sticky` 目前**类型不存在**（已核实 `typing.ts` 的 table 配置无 `sticky`）。在 `packages/components/config-provider/src/typing.ts` 的 table 配置里加：

```ts
  /** 页面级吸附全局默认，实例配置优先 */
  sticky?: boolean | TableStickyConfig
```

并把 `TableStickyConfig` 加进该文件**既有的** `import type { ... } from '@pro-design-vue/components/table/src/components/interface'`（用的是包别名，同一模块，不要新建相对路径 import）。必须保持 `import type` 以避免运行时循环依赖。Task 10 会在此处补全 `summaryPosition` 等，本步只加 `sticky`。

Run: `pnpm typecheck:web`
Expected: 通过。`mergedSticky` 现在是 `ComputedRef<boolean>`，可赋给 context 的 `ComputedRef<boolean | HeaderSticky>`，也满足两个 Header 的 `boolean | HeaderSticky` prop，无需改它们的类型。

- [ ] **Step 6: 提交（此时行为尚未切换，先保证可编译）**

```bash
cd /Users/shen/Desktop/pro-design/pro-design-vue
F=(packages/components/table/src/components/context/TableContext.ts packages/components/table/src/components/InteralTable.vue packages/components/config-provider/src/typing.ts)
git add $F && git commit -m "feat(components): wire sticky resolution into table context"
if [ -n "$(git status --porcelain -- $F)" ]; then git add $F && git commit --amend --no-edit; fi
git --no-pager status --porcelain -- $F
```

- [ ] **Step 7: 两个 Header 只读算好的 top**

`Header/Header.vue`：删除 L17 的 `import { useInjectContainer } from '../../hooks/useContainer'` 与 L36 的 `const counter = useInjectContainer()`。把 `headerClass`（L49-53）与 `headerStyle`（L59-67）替换为：

```ts
    const headerClass = computed(() => ({
      [`${props.prefixCls}-header`]: true,
      [`${props.prefixCls}-sticky-header`]: tableContext.resolvedSticky.value.header.enabled,
      [`${props.prefixCls}-show-header-scrollbar`]: showHeaderScrollbar.value,
    }))

    const headerStyle = computed<CSSProperties>(() => {
      const style: CSSProperties = { height: `${maxHeaderHeight.value}px` }
      if (tableContext.resolvedSticky.value.header.enabled) {
        style.top = `${tableContext.resolvedSticky.value.header.top}px`
      }
      return style
    })
```

**两处必须照上面保留**：`showHeaderScrollbar` 是本文件 L48 的本地 computed，写成 `tableContext.props.showHeaderScrollbar` 会丢响应性；`height: maxHeaderHeight` 是既有布局，删掉表头会塌高。

`AutoHeightHeader/Header.vue`：删除 L15 的 `useInjectContainer` import 与 L41 的 `const counter`。把 `headerClass` 里的 `[`${props.prefixCls}-sticky-header`]: props.sticky`（L66）改为 `[`${props.prefixCls}-sticky-header`]: tableContext.resolvedSticky.value.header.enabled`，并把 `headerStyle`（L74-82）替换为：

```ts
    const headerStyle = computed<CSSProperties>(() => {
      const style: CSSProperties = { height: `${maxHeaderHeight.value}px` }
      if (tableContext.resolvedSticky.value.header.enabled) {
        style.top = `${tableContext.resolvedSticky.value.header.top}px`
      }
      return style
    })
```

两个文件的 `sticky` prop 声明与 `HeaderSticky` import **保留不动**（对外兼容），只是内部不再读取。

- [ ] **Step 8: XScroll 只读算好的 bottom**

`XScroll.tsx` 把 `stickyStyle`（L46-64）整体替换为：

```ts
    const stickyStyle = computed(() => {
      // Apple 平台滚动条占位补偿，与吸附无关，两个分支都必须保留。
      // 注意是负值 px 字符串且带 || 15 兜底，不是正数 number
      const scrollBarSize = `-${tableContext.scrollBarSize.value || 15}px`
      const marginTop = isApple ? scrollBarSize : 0
      const layer = tableContext.resolvedSticky.value.scrollbar
      if (!layer.enabled) return { marginTop }
      return {
        position: 'sticky',
        bottom: `${layer.bottom}px`,
        zIndex: 8,
        marginTop,
      } as CSSProperties
    })
```

**`marginTop` 必须保留**：旧实现两个分支都返回 `marginTop: isApple ? scrollBarSize : 0`，漏掉会让 Apple 平台滚动条布局错位。`isApple` 与 `tableContext.scrollBarSize` 都是本文件既有的，直接用。

**不要删 `counter`**（L120 仍在用 `setScrollViewportHeight`）。`horizontalScrollSticky` / `paginationSticky` / `bottomPaginationHeight` / `pos` 这几个 props 声明与两处调用点的传参**保留不动**，避免波及 `InteralTable.vue` L1083 与 `Header.vue` L126 两个调用点；它们此后不再影响吸附行为。

- [ ] **Step 9: Body 顶部总结栏改读计算源**

`Body.vue` 的 `topSummaryStyle` 实际在 **L410-423**，**所有分支都以 `summaryStyle.value` 为基底**（提供 `height` 与条件性 `borderTop`）。顶部 holder（L541-545）只绑 `:style="topSummaryStyle"`，其子层是 `calc(100% + …)`，**全靠 holder 的显式高度**。因此不能返回裸 sticky 对象，否则塌高。

采用与 Step 10 对称的做法：`topSummaryStyle` 只负责吸附层，布局基底交给模板数组叠加。替换为：

```ts
    const topSummaryStyle = computed<CSSProperties>(() => {
      const layer = tableContext.resolvedSticky.value.topSummary
      if (!layer.enabled) return {}
      return {
        position: 'sticky',
        top: `${layer.top}px`,
      }
    })
```

并把 L545 的 `:style="topSummaryStyle"` 改为：

```html
      :style="[summaryStyle, topSummaryStyle]"
```

**不要加 `zIndex`**：旧实现顶部 holder 没有 zIndex，内层 `.pro-table-summary` 本身已是 3（spec 4.2）。给 holder 新增 zIndex 会凭空造层叠上下文，可能改变总结栏内固定列的相对层级。底部之所以要 7，是因为它要与滚动条 8 / 分页 9 竞争，顶部没有竞争者。

该 holder 有 `v-if="summary && summaryFixed === 'top'"`，`summaryFixed` 为真时 `summaryStyle` 不含 `position: absolute`，sticky 能生效。

- [ ] **Step 10: Body 底部总结栏新增吸底**

底部总结栏此前**没有** sticky（仅靠 flex 常驻表体底部），本步是新增能力。在 `topSummaryStyle` 之后插入：

```ts
    const bottomSummaryStickyStyle = computed(() => {
      const layer = tableContext.resolvedSticky.value.bottomSummary
      if (!layer.enabled) return {}
      return {
        position: 'sticky',
        bottom: `${layer.bottom}px`,
        zIndex: 7,
      } as CSSProperties
    })
```

**不存在 `bottomSummaryStyle`**（已核实）。底部 `RenderSlot` 的 holder（L690-696）绑的是 **`summaryStyle`**。把 L695 的 `:style="summaryStyle"` 改为：

```html
      :style="[summaryStyle, bottomSummaryStickyStyle]"
```

并在 setup 的 return 对象里（`topSummaryStyle` 附近）加上 `bottomSummaryStickyStyle`，否则模板取不到。

`z-index: 7` 低于横向滚动条的 8 与分页的 9，符合 spec 4.2。该 holder 有 `v-if="summary && summaryFixed === 'bottom'"`，只在显式吸底时渲染；此时 `summaryStyle`（L250-259）走 `summaryFixed` 为真的分支、只返回 `height` 不设 `position: absolute`，因此 sticky 能生效。

- [ ] **Step 10b: 打通底部总结栏高度上报**

Step 2 的 `bottomSummaryHeight` 目前恒为 0，降级算不准。`Body.vue` 的 `summaryHeight`（L82）由 `handleResize`（L485）写入，但该 handler 被 L553 / L607 / L703 三处共用，直接复用它上报会混入非底部的高度。**新增一个只服务底部 holder 的 handler**：

`Body.vue` 的 `emits` 数组（L54-62）加一项：

```ts
    'bottomSummaryResize',
```

在 return 对象里 `handleResize`（L485-487）之后加：

```ts
      handleBottomSummaryResize: (e: CustomEvent) => {
        // 保持既有行为：仍要写 summaryHeight，Body 自身的空态/占位计算依赖它
        summaryHeight.value = e.detail.height
        emit('bottomSummaryResize', e)
      },
```

把底部 holder 内 L703 的 `<div v-resize:height="true" @resizeheight="handleResize">` 改为 `@resizeheight="handleBottomSummaryResize"`。**只改这一处**，L553 / L607 保持 `handleResize` 不动。

`InteralTable.vue` 在 setup 的 return 对象里（`handlePaginationResize` 附近，L1022）加：

```ts
      handleBottomSummaryResize: (e: CustomEvent) => {
        bottomSummaryHeight.value = e.detail.height
      },
```

并在模板 `<ProBody>`（L1069-1081）上加一行绑定：

```html
          @bottom-summary-resize="handleBottomSummaryResize"
```

这与既有 `@resizeheight="handlePaginationResize"`（L1100）的上报模式一致，不新造机制。

- [ ] **Step 11: 静态检查与回归**

Run: `pnpm typecheck:web && pnpm lint && pnpm test:unit`
Expected: 全部通过，单测 253 个（原 227 + sticky 26）。若 lint 报 `counter` / `useInjectContainer` unused，说明 Step 7 的 import 未删净。

- [ ] **Step 12: 浏览器实测吸附栈**

**本步由控制方执行，实现者不要声称已实测。** 实现者只需保证静态检查与单测通过，并在报告里把本步标为「待控制方浏览器验证」。

Run: `pnpm dev`，打开带总结栏与分页的示例页。
Expected: 表头吸顶、顶部总结栏紧贴表头下沿、底部总结栏贴在滚动条上方、滚动条贴在分页上方，四层不重叠。给表格加 `sticky={{ offsetTop: 64 }}` 后顶部两层整体下移 64px。设 `scroll.y` 后页面级吸附全部失效、表头仍在表体内常驻。另需确认表头高度未塌（`maxHeaderHeight` 保留）、Apple 平台滚动条 `marginTop` 未丢。

- [ ] **Step 13: 提交**

```bash
cd /Users/shen/Desktop/pro-design/pro-design-vue
F=(packages/components/table/src/components/Header/Header.vue packages/components/table/src/components/AutoHeightHeader/Header.vue packages/components/table/src/components/Scrollbar/XScroll.tsx packages/components/table/src/components/Body/Body.vue packages/components/table/src/components/InteralTable.vue)
git add $F && git commit -m "refactor(components): read sticky offsets from single resolution source"
if [ -n "$(git status --porcelain -- $F)" ]; then git add $F && git commit --amend --no-edit; fi
git --no-pager status --porcelain -- $F
```

---

## Task 4: 小视口降级测量与 container 校验

**Files:**
- Modify: `packages/components/table/src/components/InteralTable.vue`

Task 2 的降级逻辑已具备且单测覆盖，但 `stickyViewportHeight` 仍是 0（不降级）。本步接入真实测量。底部栈总高无需新测量——`bottomPaginationHeight` / `scrollBarSize` / `bottomSummaryHeight` 都是既有响应式数据。

表格根元素用既有的 `rootRef`（L191 定义、L1054 绑定）。

- [ ] **Step 1: 补 import**

```ts
import { useResizeObserver } from '@vueuse/core'
import { resolveSticky, findStickyBlockerIndex } from '../utils/resolveSticky'
import devWarning from '../utils/devWarning'
```

`resolveSticky` 已在 Task 3 导入，此处是**合并同一行**，不要重复 import。`devWarning` 若已导入则跳过。`Ref` 类型若未导入，加到既有 `import type { ... } from 'vue'` 中。

- [ ] **Step 2: 解析容器并测量可视高**

在 Task 3 新增的 `stickyViewportHeight` 之后插入：

```ts
    // container 与其他新字段一样遵循「实例 > 全局」优先级（spec 7）
    const stickyContainer = computed(() => {
      const inst = typeof props.sticky === 'object' && props.sticky !== null ? props.sticky.container : undefined
      const glob =
        typeof table?.value?.sticky === 'object' && table?.value?.sticky !== null
          ? table?.value?.sticky.container
          : undefined
      return inst ?? glob
    })

    const getStickyContainerEl = (): HTMLElement | undefined => {
      const c = stickyContainer.value
      if (!c) return undefined
      if (typeof c === 'string') return (document.querySelector(c) as HTMLElement) ?? undefined
      if (typeof c === 'function') return c()
      if (c instanceof HTMLElement) return c
      return (c as Ref<HTMLElement | undefined>).value
    }

    const measureStickyViewport = () => {
      const el = getStickyContainerEl()
      stickyViewportHeight.value = el ? el.clientHeight : window.innerHeight
    }
```

- [ ] **Step 3: container 阻断校验**

紧接着插入。只校验 overflow 阻断，**不校验**「容器当前是否可滚动」——数据未加载时 `scrollHeight === clientHeight` 会造成误报：

```ts
    // container 仅用于校验：声明它是可滚动容器，但不改变 position: sticky 的实现。
    // 祖先链上的 overflow: hidden / clip 会静默使吸附失效，这里显式告警。
    const checkStickyContainer = () => {
      const el = getStickyContainerEl()
      if (!el) return
      const overflows: string[] = []
      let node: HTMLElement | null = rootRef.value ?? null
      while (node && node !== document.body) {
        overflows.push(getComputedStyle(node).overflowY)
        if (node === el) break
        node = node.parentElement
      }
      const idx = findStickyBlockerIndex(overflows)
      devWarning(
        idx === -1,
        'ProTable',
        `sticky.container 到表格的祖先链上第 ${idx + 1} 层为 overflow: ${overflows[idx]}，页面级吸附不会生效。请移除该层 overflow 或改用可滚动容器。`,
      )
    }
```

- [ ] **Step 4: 注册与清理监听**

```ts
    let stopStickyObserve: (() => void) | undefined
    onMounted(() => {
      measureStickyViewport()
      checkStickyContainer()
      window.addEventListener('resize', measureStickyViewport)
      const el = getStickyContainerEl()
      if (el) stopStickyObserve = useResizeObserver(el, measureStickyViewport).stop
    })
    onBeforeUnmount(() => {
      window.removeEventListener('resize', measureStickyViewport)
      stopStickyObserve?.()
    })
```

文件里已有 `onMounted` / `onBeforeUnmount` 钩子，Vue 支持多次注册，新增独立钩子即可，不要去改动既有钩子的内容。

- [ ] **Step 5: 静态检查**

Run: `pnpm typecheck:web && pnpm lint`
Expected: 通过。

- [ ] **Step 6: 浏览器实测降级**

Run: `pnpm dev`，把浏览器窗口高度压到 400px 以下，观察带底部总结栏 + 分页 + 横向滚动条的表格。
Expected: 底部总结栏先失去吸底（回到表体内），继续压低则滚动条也失去吸底，分页始终吸底。恢复窗口高度后两者依次恢复。控制台无告警。

再给表格套一层 `overflow: hidden` 的父元素并声明 `sticky={{ container: '#scroll-root' }}`。
Expected: 控制台出现 `ProTable` 的 overflow 阻断告警，指出第几层。

- [ ] **Step 7: 提交**

```bash
cd /Users/shen/Desktop/pro-design/pro-design-vue
F=(packages/components/table/src/components/InteralTable.vue)
git add $F && git commit -m "feat(components): degrade bottom sticky stack on short viewports"
if [ -n "$(git status --porcelain -- $F)" ]; then git add $F && git commit --amend --no-edit; fi
git --no-pager status --porcelain -- $F
```

> 已按审查结论补录两处延后项（不阻塞）：① `checkStickyContainer` 未标记「声明的容器是否命中祖先链」，container 指向祖先链之外或 `document.body` 时告警可能不准（用户误配置场景）；② `container` 为延迟求值的 `Ref` / 函数、在 mount 后才就绪时不会重建 ResizeObserver 或重校验。均属边界，常规用法（模板 ref / 同步传入）无影响。

---

## Task 5: resolveSummary 聚合与格式化

**Files:**
- Create: `packages/components/table/src/utils/resolveSummary.ts`
- Test: `packages/components/table/__tests__/resolve-summary.test.ts`

修掉既有缺陷：`Cell.vue` 的 `total`（L71-79）用 `Number(record[dataIndex])` 累加，遇 `NaN` 直接 `break`，导致后面所有行被丢弃且无任何提示。新实现**跳过**非数值而非中断。

注意 `Number(null)` / `Number('')` / `Number([])` 都是 `0`，不能只靠 `Number.isFinite` 判定，必须先按类型筛。

- [ ] **Step 1: 写失败的测试**

Create `packages/components/table/__tests__/resolve-summary.test.ts`：

```ts
import assert from 'node:assert/strict'
import test from 'node:test'

import {
  toFiniteNumber,
  aggregate,
  formatSummaryValue,
  getRecordValue,
} from '../src/utils/resolveSummary'

test('合法数值与数字字符串被接受', () => {
  assert.equal(toFiniteNumber(12), 12)
  assert.equal(toFiniteNumber('12.5'), 12.5)
  assert.equal(toFiniteNumber(0), 0)
  assert.equal(toFiniteNumber(-3), -3)
})

test('空值与非数值被拒绝而非当作 0', () => {
  for (const v of [null, undefined, '', '  ', 'abc', true, false, {}, [], NaN, Infinity]) {
    assert.equal(toFiniteNumber(v), undefined, `应拒绝 ${JSON.stringify(v)}`)
  }
})

test('sum 跳过非数值且不中断后续累加', () => {
  // 旧实现在 'abc' 处 break，只会得到 10
  assert.equal(aggregate('sum', [10, 'abc', 20, null, 30]), 60)
})

test('sum 接受数字字符串', () => {
  assert.equal(aggregate('sum', ['1.5', 2, '2.5']), 6)
})

test('avg 按有效数值个数求均值', () => {
  assert.equal(aggregate('avg', [10, 'abc', 20, null]), 15)
})

test('count 只计有效数值', () => {
  assert.equal(aggregate('count', [10, 'abc', 20, null, '30']), 3)
})

test('max 与 min 忽略非数值', () => {
  assert.equal(aggregate('max', [10, 'abc', 99, null, 30]), 99)
  assert.equal(aggregate('min', [10, 'abc', 99, null, 30]), 10)
})

test('无有效数值时各聚合返回 0', () => {
  for (const m of ['sum', 'avg', 'count', 'max', 'min'] as const) {
    assert.equal(aggregate(m, ['abc', null, undefined]), 0)
    assert.equal(aggregate(m, []), 0)
  }
})

test('precision 保留小数位', () => {
  assert.equal(formatSummaryValue(12.3456, { precision: 2 }), '12.35')
  assert.equal(formatSummaryValue(12, { precision: 2 }), '12.00')
})

test('precision 不作用于字符串', () => {
  assert.equal(formatSummaryValue('合计', { precision: 2 }), '合计')
})

test('prefix 与 suffix 拼接', () => {
  assert.equal(formatSummaryValue(12.5, { precision: 1, prefix: '￥', suffix: ' 元' }), '￥12.5 元')
  assert.equal(formatSummaryValue(8, {}), '8')
})

test('按 dataIndex 取值', () => {
  assert.equal(getRecordValue({ age: 18 }, 'age'), 18)
  assert.equal(getRecordValue({ age: 18 }, 'missing'), undefined)
  assert.equal(getRecordValue({ age: 18 }, undefined), undefined)
})

test('按数组路径取值', () => {
  assert.equal(getRecordValue({ user: { age: 18 } }, ['user', 'age']), 18)
  assert.equal(getRecordValue({ user: null }, ['user', 'age']), undefined)
})
```

- [ ] **Step 2: 运行测试确认失败**

Run: `pnpm tsx --test packages/components/table/__tests__/resolve-summary.test.ts`
Expected: FAIL，`Cannot find module '../src/utils/resolveSummary'`。

- [ ] **Step 3: 写实现**

Create `packages/components/table/src/utils/resolveSummary.ts`：

```ts
import type { DataIndex, DefaultRecordType, SummaryMethod } from '../components/interface'

/**
 * 只有真正的数值与数字字符串参与聚合。
 * Number(null) / Number('') / Number([]) 都是 0，故必须先按类型筛，不能只判 isFinite。
 */
export const toFiniteNumber = (v: unknown): number | undefined => {
  if (typeof v === 'number') return Number.isFinite(v) ? v : undefined
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v)
    return Number.isFinite(n) ? n : undefined
  }
  return undefined
}

/** 五种聚合。非数值跳过而非中断，无有效值时统一返回 0 */
export const aggregate = (method: SummaryMethod, values: readonly unknown[]): number => {
  const nums: number[] = []
  for (const v of values) {
    const n = toFiniteNumber(v)
    if (n !== undefined) nums.push(n)
  }
  if (!nums.length) return 0
  switch (method) {
    case 'count':
      return nums.length
    case 'avg':
      return nums.reduce((a, b) => a + b, 0) / nums.length
    case 'max':
      return Math.max(...nums)
    case 'min':
      return Math.min(...nums)
    case 'sum':
    default:
      return nums.reduce((a, b) => a + b, 0)
  }
}

/** precision 只作用于数值；prefix / suffix 始终拼接 */
export const formatSummaryValue = (
  value: number | string,
  cfg: { precision?: number; prefix?: string; suffix?: string },
): string => {
  const text =
    typeof value === 'number' && cfg.precision !== undefined
      ? value.toFixed(cfg.precision)
      : String(value)
  return `${cfg.prefix ?? ''}${text}${cfg.suffix ?? ''}`
}

/** 支持字符串与数组路径两种 dataIndex */
export const getRecordValue = (
  record: DefaultRecordType,
  dataIndex?: DataIndex,
): unknown => {
  if (dataIndex === undefined || dataIndex === null) return undefined
  const path = Array.isArray(dataIndex) ? dataIndex : [dataIndex]
  let cur: any = record
  for (const k of path) {
    if (cur === null || cur === undefined) return undefined
    cur = cur[k]
  }
  return cur
}
```

- [ ] **Step 4: 运行测试确认通过**

Run: `pnpm tsx --test packages/components/table/__tests__/resolve-summary.test.ts`
Expected: PASS，`# pass 13`、`# fail 0`。

- [ ] **Step 5: 提交**

```bash
cd /Users/shen/Desktop/pro-design/pro-design-vue
F=(packages/components/table/src/utils/resolveSummary.ts packages/components/table/__tests__/resolve-summary.test.ts)
git add $F && git commit -m "feat(components): add summary aggregation that skips non-numeric values"
if [ -n "$(git status --porcelain -- $F)" ]; then git add $F && git commit --amend --no-edit; fi
git --no-pager status --porcelain -- $F
```

> 审查确认无阻塞。转交渲染层（Task 8）的落地项：① `precision` 需做 `0..100` 范围校验，否则 `toFixed` 对非法值直接 `RangeError` 崩溃；② 若后续出现「不翻页全量几十万行」的 max/min 聚合，`Math.max(...nums)` 展开有栈溢出风险（当前 `pageData` 分页场景不触发，暂不改）；③ `toFiniteNumber` 对 `'0x10'`/`'0b11'` 会宽松解析为 16/3，若产品明确只接受十进制再收紧并补测。

---

## Task 6: 三入口择一、定位解析与列级收集

**Files:**
- Modify: `packages/components/table/src/utils/resolveSummary.ts`
- Modify: `packages/components/table/__tests__/resolve-summary.test.ts`

**为什么 colSpan 剔除必须在这里做**：`Row.vue` 的 `cellPropsList`（L62-64）按 index 升序排序后，用 `startIndex = index + colSpan` 推进，但它**不会**剔除落在前序 colSpan 覆盖区内的格子——两个格子会同时进入 `allCellsConfig`，宽度相加导致重叠。所以剔除必须在生成配置阶段完成。

- [ ] **Step 1: 追加失败的测试**

在 `resolve-summary.test.ts` 末尾追加：

```ts
const col = (over: Record<string, any> = {}) => ({
  columnKey: 'k',
  columnIndex: 0,
  dataIndex: 'v',
  ...over,
})

test('三入口优先级：插槽 > 表格 prop > 列级', () => {
  assert.equal(pickSummarySource(true, true, true), 'slot')
  assert.equal(pickSummarySource(false, true, true), 'prop')
  assert.equal(pickSummarySource(false, false, true), 'column')
  assert.equal(pickSummarySource(false, false, false), 'none')
})

test('单行可省略数组，数组元素恒为行对象', () => {
  const row = { cells: [{ index: 0, text: '合计' }] }
  assert.deepEqual(normalizeSummaryRows(row), [row])
  assert.deepEqual(normalizeSummaryRows([row, row]), [row, row])
  assert.deepEqual(normalizeSummaryRows(undefined), [])
})

test('定位优先级 columnKey > dataIndex > index', () => {
  const columns = [
    col({ columnKey: 'name', dataIndex: 'name', columnIndex: 0 }),
    col({ columnKey: 'age', dataIndex: 'age', columnIndex: 1 }),
  ] as any
  assert.equal(resolveCellIndex({ columnKey: 'age', dataIndex: 'name', index: 0 }, columns), 1)
  assert.equal(resolveCellIndex({ dataIndex: 'age', index: 0 }, columns), 1)
  assert.equal(resolveCellIndex({ index: 0 }, columns), 0)
})

test('定位不到、三者皆缺、index 越界均返回 -1', () => {
  const columns = [col({ columnKey: 'name', dataIndex: 'name' })] as any
  assert.equal(resolveCellIndex({ columnKey: 'missing' }, columns), -1)
  assert.equal(resolveCellIndex({ dataIndex: 'missing' }, columns), -1)
  assert.equal(resolveCellIndex({ text: '合计' }, columns), -1)
  // index 越界必须拒绝：SummaryCtx.column 对外承诺非空，放行会让用户回调拿到 undefined
  assert.equal(resolveCellIndex({ index: 1 }, columns), -1)
  assert.equal(resolveCellIndex({ index: 99 }, columns), -1)
  assert.equal(resolveCellIndex({ index: -1 }, columns), -1)
})

test('dataIndex 数组路径可定位', () => {
  const columns = [col({ columnKey: 'a', dataIndex: ['user', 'age'] })] as any
  assert.equal(resolveCellIndex({ dataIndex: ['user', 'age'] }, columns), 0)
})

test('列级 summary:true 展开为默认 sum', () => {
  const { cells, skipped } = collectColumnSummary([
    { columnIndex: 0, summary: { text: '合计' } },
    { columnIndex: 1, summary: true },
  ])
  assert.equal(skipped.length, 0)
  assert.deepEqual(cells[0], { text: '合计', index: 0, colSpan: 1 })
  assert.deepEqual(cells[1], { index: 1, colSpan: 1 })
})

test('列级未配置或 false 的列被忽略', () => {
  assert.equal(hasColumnSummary([{ columnIndex: 0 }, { columnIndex: 1, summary: false }]), false)
  assert.equal(hasColumnSummary([{ columnIndex: 0, summary: true }]), true)
  assert.equal(
    collectColumnSummary([{ columnIndex: 0 }, { columnIndex: 1, summary: false }]).cells.length,
    0,
  )
})

test('被前序 colSpan 覆盖的列配置被剔除', () => {
  const { cells, skipped } = collectColumnSummary([
    { columnIndex: 0, summary: { text: '合计', colSpan: 2 } },
    { columnIndex: 1, summary: true },
    { columnIndex: 2, summary: true },
  ])
  assert.deepEqual(skipped, [1])
  assert.deepEqual(
    cells.map((c) => c.index),
    [0, 2],
  )
})

test('列级按 columnIndex 升序处理，与传入顺序无关', () => {
  const { cells } = collectColumnSummary([
    { columnIndex: 2, summary: true },
    { columnIndex: 0, summary: { text: '合计' } },
  ])
  assert.deepEqual(
    cells.map((c) => c.index),
    [0, 2],
  )
})
```

把该文件首部 import 补上新函数：

```ts
import {
  toFiniteNumber,
  aggregate,
  formatSummaryValue,
  getRecordValue,
  pickSummarySource,
  normalizeSummaryRows,
  resolveCellIndex,
  collectColumnSummary,
  hasColumnSummary,
} from '../src/utils/resolveSummary'
```

- [ ] **Step 2: 运行测试确认失败**

Run: `pnpm tsx --test packages/components/table/__tests__/resolve-summary.test.ts`
Expected: FAIL，报 `pickSummarySource is not a function` 或导出不存在。

- [ ] **Step 3: 写实现**

在 `resolveSummary.ts` 的 import 区补类型：

```ts
import type {
  DataIndex,
  DefaultRecordType,
  FinallyColumnType,
  SummaryMethod,
  TableColumnSummaryConfig,
  TableSummaryCellConfig,
  TableSummaryConfig,
} from '../components/interface'
```

在文件末尾追加：

```ts
export type SummarySource = 'slot' | 'prop' | 'column' | 'none'

/** 三入口互斥，只生效优先级最高的一个，不合并 */
export const pickSummarySource = (
  hasSlot: boolean,
  hasProp: boolean,
  hasColumn: boolean,
): SummarySource => {
  if (hasSlot) return 'slot'
  if (hasProp) return 'prop'
  if (hasColumn) return 'column'
  return 'none'
}

/** 数组元素恒为行对象；单行可省略数组 */
export const normalizeSummaryRows = (
  summary?: TableSummaryConfig | TableSummaryConfig[],
): TableSummaryConfig[] => {
  if (!summary) return []
  return Array.isArray(summary) ? summary : [summary]
}

/** 定位优先级 columnKey > dataIndex > index；找不到或三者皆缺返回 -1 */
export const resolveCellIndex = (
  cell: TableSummaryCellConfig,
  columns: readonly FinallyColumnType[],
): number => {
  if (cell.columnKey !== undefined) {
    return columns.findIndex((c) => c.columnKey === cell.columnKey)
  }
  if (cell.dataIndex !== undefined) {
    const key = JSON.stringify(cell.dataIndex)
    return columns.findIndex((c) => JSON.stringify(c.dataIndex) === key)
  }
  // index 必须校验越界：SummaryCtx.column 对外承诺非空，
  // 若放行越界序号，Cell.vue 取到 undefined 列会让用户回调崩溃
  if (cell.index !== undefined) {
    return cell.index >= 0 && cell.index < columns.length ? cell.index : -1
  }
  return -1
}

export interface ColumnSummaryInput {
  columnIndex: number
  summary?: boolean | TableColumnSummaryConfig
}

const hasSummaryConfig = (c: ColumnSummaryInput): boolean =>
  c.summary !== undefined && c.summary !== false

export const hasColumnSummary = (columns: readonly ColumnSummaryInput[]): boolean =>
  columns.some(hasSummaryConfig)

/**
 * 收集列级配置并按 columnIndex 升序生成单元格。
 * 被前序 colSpan 覆盖的列必须剔除：Row.vue 不会自动去重，两个格子同时进入布局会宽度重叠。
 * 返回 skipped 供调用方告警。
 */
export const collectColumnSummary = (
  columns: readonly ColumnSummaryInput[],
): { cells: TableSummaryCellConfig[]; skipped: number[] } => {
  const sorted = columns.filter(hasSummaryConfig).sort((a, b) => a.columnIndex - b.columnIndex)
  const cells: TableSummaryCellConfig[] = []
  const skipped: number[] = []
  let covered = -1
  for (const c of sorted) {
    if (c.columnIndex <= covered) {
      skipped.push(c.columnIndex)
      continue
    }
    const cfg: TableColumnSummaryConfig = c.summary === true ? {} : (c.summary as TableColumnSummaryConfig)
    const colSpan = Math.max(1, cfg.colSpan ?? 1)
    cells.push({ ...cfg, index: c.columnIndex, colSpan })
    covered = c.columnIndex + colSpan - 1
  }
  return { cells, skipped }
}
```

`columns.filter(...).sort(...)` 作用在 filter 产生的新数组上，不会改动传入的 `allColumns`。

- [ ] **Step 4: 运行测试确认通过**

Run: `pnpm tsx --test packages/components/table/__tests__/resolve-summary.test.ts`
Expected: PASS，`# pass 22`、`# fail 0`。

- [ ] **Step 5: 提交**

```bash
cd /Users/shen/Desktop/pro-design/pro-design-vue
F=(packages/components/table/src/utils/resolveSummary.ts packages/components/table/__tests__/resolve-summary.test.ts)
git add $F && git commit -m "feat(components): add summary source picking and column-level collection"
if [ -n "$(git status --porcelain -- $F)" ]; then git add $F && git commit --amend --no-edit; fi
git --no-pager status --porcelain -- $F
```

> 审查无阻塞。可延后边界补强（不阻塞，若后续渲染层使用暴露再随行为加测试）：① `resolveCellIndex` 的 `index` 可加 `Number.isInteger` 守卫，否则 `1.5` 会通过越界检查、`columns[1.5]` 得 undefined 破坏「SummaryCtx.column 非空」契约；② 可补 3 个回归用例：`colSpan:0` 钳制、`normalizeSummaryRows([])`、数字 `dataIndex` 定位。

---

## Task 7: 修复 Cell.vue 的 align 失效与聚合中断

**Files:**
- Modify: `packages/components/table/src/components/Summary/Cell.vue`

两个既有缺陷：

1. **`align` 是死 prop**：L36 声明了，但模板（L5）只绑 `cellConfig.style`，`align` 从未落到 `text-align`。
2. **sum 静默少算**：`total`（L71-79）遇 `NaN` 直接 `break`，后续行全被丢弃且无提示。

另外 `isValidColumnIndex`（L61-66）用 `<= allColumns.length`，`index` 等于长度时越界一格却不告警，`column` 取到 `undefined`。

本任务**不新增** `method` / `precision` 等 props——声明式配置的聚合与格式化在 Task 8 的渲染层完成，`Cell.vue` 只负责布局与向后兼容的插槽作用域。文件里既有的 `cellStyle`（L87-96）是未被使用的死代码，本次不动，避免扩大改动面。

- [ ] **Step 1: 聚合改走纯函数**

import 区加：

```ts
import { aggregate, getRecordValue } from '../../utils/resolveSummary'
```

把 `total`（L71-79）替换为：

```ts
    const total = computed(() => {
      const column = tableContext.allColumns.value[columnIndex.value]
      if (!column) return 0
      return aggregate(
        'sum',
        tableContext.pageData.value.map((r) => getRecordValue(r, column.dataIndex)),
      )
    })
```

- [ ] **Step 2: 修正 index 边界**

把 `isValidColumnIndex`（L61-66）替换为：

```ts
    const isValidColumnIndex = computed(
      () =>
        columnIndex.value >= 0 && columnIndex.value < tableContext.allColumns.value.length,
    )
```

- [ ] **Step 3: align 落到 text-align**

在 `cellStyle` 之后插入：

```ts
    const alignStyle = computed<CSSProperties>(() =>
      props.align ? { textAlign: props.align } : {},
    )
```

把模板第 5 行的 `:style="cellConfig.style"` 改为：

```html
    :style="[cellConfig.style, alignStyle]"
```

并在 setup 的 return 对象里加 `alignStyle`。

用数组叠加而非改 `cellConfig.style`，是为了不覆盖 `Row.vue` 算好的 width / order / fixed 定位。

- [ ] **Step 4: 静态检查与回归**

Run: `pnpm typecheck:web && pnpm lint && pnpm test:unit`
Expected: 全部通过。

- [ ] **Step 5: 浏览器实测两个修复**

Run: `pnpm dev`，用 `#summary` 插槽写一行合计，其中一列数据故意含 `'abc'` 与 `null`，并给某个 `SummaryCell` 加 `align="right"`。
Expected: 合计值包含非数值行之后的所有数值（不再少算）；该格内容右对齐。

- [ ] **Step 6: 提交**

```bash
cd /Users/shen/Desktop/pro-design/pro-design-vue
F=(packages/components/table/src/components/Summary/Cell.vue)
git add $F && git commit -m "fix(components): apply summary cell align and skip non-numeric values"
if [ -n "$(git status --porcelain -- $F)" ]; then git add $F && git commit --amend --no-edit; fi
git --no-pager status --porcelain -- $F
```

---

## Task 8: 声明式配置渲染为组件树

**Files:**
- Create: `packages/components/table/src/components/Summary/Declarative.tsx`

把行配置渲染成现有 `SummaryRow` + `SummaryCell`，复用 `Row.vue` 的 fixed 分区、占位格与宽度计算，不重写布局。

内容优先级严格按 spec：`render` > `value` > `method` > `text`。其中「无定位信息或该列无 `dataIndex`」时忽略 `method`，落到 `text`。

定位解析放在 `computed` 里而非 render 函数里，这样告警只在依赖变化时触发一次，不会每帧重复。

- [ ] **Step 1: 新建组件**

Create `packages/components/table/src/components/Summary/Declarative.tsx`：

```tsx
import { computed, defineComponent } from 'vue'
import { useInjectTable } from '../context/TableContext'
import SummaryRow from './Row.vue'
import SummaryCell from './Cell.vue'
import {
  aggregate,
  formatSummaryValue,
  getRecordValue,
  resolveCellIndex,
} from '../../utils/resolveSummary'
import devWarning from '../../utils/devWarning'

import type { PropType } from 'vue'
import type {
  SummaryContent,
  SummaryCtx,
  TableSummaryCellConfig,
  TableSummaryConfig,
} from '../interface'

export default defineComponent({
  name: 'ProTableSummaryDeclarative',
  props: {
    rows: { type: Array as PropType<TableSummaryConfig[]>, required: true },
  },
  setup(props) {
    const tableContext = useInjectTable()

    const resolvedRows = computed(() =>
      props.rows.map((row, ri) => ({
        key: row.key ?? ri,
        cells: row.cells
          .map((cfg, ci) => {
            const index = resolveCellIndex(cfg, tableContext.allColumns.value)
            devWarning(
              index >= 0,
              'ProTable',
              `总结栏第 ${ri + 1} 行第 ${ci + 1} 格定位不到列，已忽略。请改用 columnKey 或 dataIndex 定位。`,
            )
            return { cfg, index, key: ci }
          })
          .filter((c) => c.index >= 0),
      })),
    )

    const renderContent = (cfg: TableSummaryCellConfig, ctx: SummaryCtx): SummaryContent => {
      if (cfg.render) return cfg.render(ctx)
      if (cfg.value) return formatSummaryValue(cfg.value(ctx), cfg)
      const dataIndex = ctx.column?.dataIndex
      if (dataIndex !== undefined) {
        const method = cfg.method ?? 'sum'
        // sum 已由 Cell 算好，直接复用，避免重复遍历
        const total =
          method === 'sum'
            ? ctx.total
            : aggregate(
                method,
                ctx.data.map((r) => getRecordValue(r, dataIndex)),
              )
        return formatSummaryValue(total, cfg)
      }
      return cfg.text ?? ''
    }

    return () =>
      resolvedRows.value.map((row) => (
        <SummaryRow key={row.key}>
          {{
            default: () =>
              row.cells.map((cell) => (
                <SummaryCell
                  key={cell.key}
                  index={cell.index}
                  colSpan={cell.cfg.colSpan}
                  align={cell.cfg.align}
                >
                  {{ default: (ctx: SummaryCtx) => renderContent(cell.cfg, ctx) }}
                </SummaryCell>
              )),
          }}
        </SummaryRow>
      ))
  },
})
```

slot 用 `{{ default: ... }}` 对象形式而非裸函数，这是 Vue 3 JSX 里最可靠的写法。

> 原计划给 `Declarative` 与 `<SummaryRow>` 传了 `type: 'top' | 'bottom'`，已删除。核实后确认：`Row.vue` 的 `defineComponent` 无任何 props（`Summary/Row.vue` L23-25），`type` 全链路无消费方——顶/底总结栏的位置与吸附完全由 `Body` 的 holder（`topSummaryStyle` / `bottomSummaryStickyStyle`，Task 3 已接）与 `resolvedSticky` 决定，行组件本身不感知自身位置。规格 §5.6 要求「渲染为现有组件树、复用布局不重写」，给 `Row.vue` 加 `type` prop 属超范围。Task 9 的 `mergedSummarySlot` 也同步不传 `type`。

- [ ] **Step 2: 类型检查**

Run: `pnpm typecheck:web`
Expected: 通过。若报 `SummaryCtx` 的 `column` 可能为 undefined，说明 `ctx.column?.dataIndex` 的可选链是必要的防御——`Cell.vue` 在 index 越界时确实会传 undefined，保留可选链。

- [ ] **Step 3: 提交**

```bash
cd /Users/shen/Desktop/pro-design/pro-design-vue
F=(packages/components/table/src/components/Summary/Declarative.tsx)
git add $F && git commit -m "feat(components): render declarative summary config as component tree"
if [ -n "$(git status --porcelain -- $F)" ]; then git add $F && git commit --amend --no-edit; fi
git --no-pager status --porcelain -- $F
```

---

## Task 9: 三入口择一接入 InteralTable

**Files:**
- Modify: `packages/components/table/src/components/InteralTable.vue`
- Modify: `packages/components/config-provider/src/typing.ts`（前置：补全局 `summaryPosition` 类型，供 `mergedSummaryPosition` 读全局新字段）

**已核实**（行号为当前快照，以符号名定位）：`setup(props, { expose, emit, slots })`（L135）故 `slots` 可用；`allColumns` 不是裸变量，要用 **`columns.allColumns.value`**；`columns` 在 L380 附近才定义，因此新增的 summary computed 必须放在 `bottomPaginationStyle`（L756）之后。`mergedSummaryFixed` 现位于 L150-154；context `summaryFixed: mergedSummaryFixed` 在 L1028；return 对象里 `mergedSummaryFixed` 在 L1110；模板 `:summary-fixed="mergedSummaryFixed"` 在 L1173、`:summary="$slots.summary"` 在 L1174。

Body 的 summary 是通过 `:summary="$slots.summary"`（L1174）传下去的**函数**，所以只要把这里换成一个渲染 `Declarative` 的函数，Body 侧无需任何改动。

- [ ] **Step 1: 补 import**

```ts
import SummaryDeclarative from './Summary/Declarative'
import {
  collectColumnSummary,
  hasColumnSummary,
  normalizeSummaryRows,
  pickSummarySource,
} from '../utils/resolveSummary'
```

`h` 合并进既有的 `from 'vue'` import（**`watchEffect` 已在 L15 导入，无需重复**）；`TableSummaryConfig` 合并进既有的 `from './interface'` type import（L71-82，当前无该项，需新增）。

- [ ] **Step 2: 全局类型前置 + summaryPosition 取代 summaryFixed**

**2a（typing.ts）**：`mergedSummaryPosition` 要读「全局新字段 `summaryPosition`」（规格 §7 L305-307 合并优先级：实例新 > 实例旧 > 全局 > 默认），但 typing.ts 尚无该项。先在 `packages/components/config-provider/src/typing.ts` 补类型：把既有 type import（L12-19，已含 `TableStickyConfig`）增补 `SummaryFixed`、`SummaryPosition` 两个类型；把 L47 的 `summaryFixed?: boolean` 替换为：

```ts
  /** @deprecated 使用 `summaryPosition` */
  summaryFixed?: SummaryFixed
  /** 总结栏在表体内的位置 */
  summaryPosition?: SummaryPosition
```

（`sticky?: boolean | TableStickyConfig` 已在 L48-49，Task 3 完成，无需再加。）

**2b（InteralTable.vue）**：把 `mergedSummaryFixed`（L150-154）替换为：

```ts
    const mergedSummaryPosition = computed(() => {
      const raw =
        props.summaryPosition ??
        props.summaryFixed ??
        table?.value?.summaryPosition ??
        table?.value?.summaryFixed
      return raw === true || raw === ('' as any) ? 'bottom' : (raw ?? false)
    })
```

同步改三处引用：L1028 的 `summaryFixed: mergedSummaryFixed` → `summaryFixed: mergedSummaryPosition`（**context 字段名保持 `summaryFixed`**，Body 侧不改）；L1110 return 里的 `mergedSummaryFixed` → `mergedSummaryPosition`；L1173 模板 `:summary-fixed="mergedSummaryFixed"` → `:summary-fixed="mergedSummaryPosition"`。

- [ ] **Step 3: 择一与行配置**

在 `bottomPaginationStyle` 之后插入：

```ts
    const summarySource = computed(() =>
      pickSummarySource(
        !!slots.summary,
        !!props.summary,
        hasColumnSummary(columns.allColumns.value),
      ),
    )

    const summaryRows = computed<TableSummaryConfig[]>(() => {
      if (summarySource.value === 'prop') return normalizeSummaryRows(props.summary)
      if (summarySource.value === 'column') {
        const { cells, skipped } = collectColumnSummary(columns.allColumns.value)
        devWarning(
          !skipped.length,
          'ProTable',
          `列级 summary 中序号 ${skipped.join(', ')} 的列被前序 colSpan 覆盖，其配置已忽略。`,
        )
        return cells.length ? [{ cells }] : []
      }
      return []
    })

    const mergedSummarySlot = computed(() => {
      if (summarySource.value === 'slot') return slots.summary
      if (!summaryRows.value.length) return undefined
      return () =>
        h(SummaryDeclarative, {
          rows: summaryRows.value,
        })
    })

    // 低优先级配置被忽略时显式告警，避免静默丢弃难以排查
    watchEffect(() => {
      const src = summarySource.value
      const hasProp = !!props.summary
      const hasCol = hasColumnSummary(columns.allColumns.value)
      if (src === 'slot') {
        devWarning(
          !hasProp,
          'ProTable',
          '#summary 插槽已生效，表格级 summary prop 被忽略。三者只能用一个。',
        )
        devWarning(
          !hasCol,
          'ProTable',
          '#summary 插槽已生效，列级 column.summary 被忽略。三者只能用一个。',
        )
      } else if (src === 'prop') {
        devWarning(
          !hasCol,
          'ProTable',
          '表格级 summary prop 已生效，列级 column.summary 被忽略。三者只能用一个。',
        )
      }
    })
```

- [ ] **Step 4: 换掉传给 Body 的 summary**

把 L1079 的 `:summary="$slots.summary"` 改为：

```html
          :summary="mergedSummarySlot"
```

并把 `mergedSummarySlot` 加进 setup 的 return 对象。

- [ ] **Step 5: 静态检查与回归**

Run: `pnpm typecheck:web && pnpm lint && pnpm test:unit`
Expected: 全部通过，单测 275 个（227 + sticky 26 + summary 22）。

- [ ] **Step 6: 浏览器实测三入口**

Run: `pnpm dev`，依次验证：

1. 列级：给三列分别写 `summary: { text: '合计' }`、`summary: true`、`summary: { method: 'avg', precision: 1 }`，并设 `summaryPosition: 'bottom'`。Expected: 底部出现一行合计，第三列为一位小数的均值。
2. 列设置里隐藏「年龄」列。Expected: 该列合计随之消失，其余列合计位置正确不串位。
3. 再加表格级 `summary` prop。Expected: 列级失效、控制台出现忽略告警，渲染表格级配置。
4. 再加 `#summary` 插槽。Expected: 插槽生效，另两者被忽略并告警。
5. 给某列写 `summary: { colSpan: 2 }` 且下一列也写 `summary: true`。Expected: 下一列配置被剔除并告警，合计行不出现宽度重叠。
6. 只写列级 `summary` 而**不写** `summaryPosition`。Expected: 合计在表体内部（不吸底），符合既有语义。

- [ ] **Step 7: 提交**

```bash
cd /Users/shen/Desktop/pro-design/pro-design-vue
F=(packages/components/table/src/components/InteralTable.vue packages/components/config-provider/src/typing.ts)
git add $F && git commit -m "feat(components): support column-level and table-level summary config"
if [ -n "$(git status --porcelain -- $F)" ]; then git add $F && git commit --amend --no-edit; fi
git --no-pager status --porcelain -- $F
```

---

## Task 10: 全局配置类型、包入口导出与样式核实

**Files:**
- Modify: `packages/components/table/index.ts`（类型导出区，约 L52-70）

- [ ] **Step 1: 补包入口类型导出**

> typing.ts 的 `summaryFixed` 窄化修正与 `summaryPosition` 全局默认已由 **Task 9** 完成；`sticky?: boolean | TableStickyConfig` 已由 **Task 3** 完成。本任务**无需再改 typing.ts**。

`table/index.ts` 用「顶部 `import type` + 底部 `export type { 本地名 as ProTable别名 }`（**无 `from`**）」的惯例导出用户类型（`ColumnType as ProTableColumnType` 等）。Task 1 新增的 summary/sticky 类型全部未导出——用户在 TS 里构造 `summary` 行配置数组或 `value` / `render` 回调时拿不到类型。**两处都要改**：① 顶部 `import type { ... } from './src/components/interface'`（L11-28）增补这 8 个类型名；② 底部无 `from` 的 `export type`（L52-70）末尾追加下面 8 个 `本地名 as ProTable别名`：

```ts
  TableStickyConfig as ProTableStickyConfig,
  TableSummaryConfig as ProTableSummaryConfig,
  TableSummaryCellConfig as ProTableSummaryCellConfig,
  TableColumnSummaryConfig as ProTableColumnSummaryConfig,
  SummaryCtx as ProTableSummaryCtx,
  SummaryMethod as ProTableSummaryMethod,
  SummaryPosition as ProTableSummaryPosition,
  SummaryContent as ProTableSummaryContent,
```

放进既有的无 `from` 的 `export type { ... }` 块（L52-70）内，不要新开 export 语句；也不要漏掉顶部 import（否则 L52 块里引用的是未导入名字，typecheck 报 TS2304/TS2552）。`SummaryCtx` 与 `context/SummaryContext.ts` 的同名 InjectionKey 不冲突（后者未在入口导出），别名 `ProTableSummaryCtx` 也避免歧义。

- [ ] **Step 2: 核实样式是否需要改动**

Run: `pnpm dev`，观察底部总结栏吸底时与横向滚动条、分页的层叠关系。

**核实结论：`table.less` 无需改动。** 理由：底部总结栏的 `z-index: 7` 由 Task 3 Step 10 内联在 `.pro-table-summary-holder` 上，低于滚动条的 8 与分页的 9；`.pro-table-summary` 自身的 `z-index: 3`（`table.less:1100`）处于 holder 的层叠上下文内部，不参与与滚动条的比较，且它已带 `background: var(--pro-table-summary-bg)`，不会透出下方内容。

仅当实测出现内容穿透或层级压盖时，才回到此处补样式，并把实际改动写进本步骤。**不要为了凑改动而修改 less。**

- [ ] **Step 3: 静态检查**

Run: `pnpm typecheck:web && pnpm lint`
Expected: 通过。

- [ ] **Step 4: 实测全局配置**

在 `docs/examples/table/global-config.vue` 里通过 ConfigProvider 设 `table: { sticky: { offsetTop: 40 }, summaryPosition: 'bottom' }`。
Expected: 所有表格默认吸顶偏移 40、总结栏吸底；个别表格写 `sticky={{ offsetTop: 0 }}` 能覆盖全局。

> **已知非阻断项（Task 9 code review 遗留，记入收尾清单，不属本任务）**
> 1. `pickSummarySource` 用 truthiness 判 prop 生效：`summary: []` 会被判 prop 生效但渲染空结果（同时压制列级）；`summary: {}`（非法形）会在 `Declarative` 内 `row.cells.map` 抛 TypeError。可在后续对空数组/缺 `cells` 形状做归一化或 devWarning。
> 2. `mergedSummaryPosition` 的 `raw === ''` 兜底原为旧 `summaryFixed` 布尔属性写法，现也作用于新字段 `summaryPosition`（Vue 裸写 `summary-position` 传 `''` 会被映射成 `'bottom'`），超出 `SummaryPosition` 定义，概率极低。
> 3. `summaryFixed` 目前只有 `@deprecated` JSDoc，无运行时废弃告警；与既有 `paginationSticky`/`horizontalScrollSticky` 口径一致，可在文档任务（Task 11）统一说明。

- [ ] **Step 5: 提交**

```bash
cd /Users/shen/Desktop/pro-design/pro-design-vue
F=(packages/components/table/index.ts)
git add $F && git commit -m "feat(components): expose sticky and summary config types"
if [ -n "$(git status --porcelain -- $F)" ]; then git add $F && git commit --amend --no-edit; fi
git --no-pager status --porcelain -- $F
```

---

## Task 11: 文档、skill 同步与 changeset

**Files:**
- Modify: `docs/component/table.md`
- Modify: `docs/examples/table/sticky.vue`
- Modify: `docs/examples/table/summary.vue`
- Modify: `.agents/skills/pro-design-components/demo/table.md`
- Modify: `.codebuddy/skills/pro-design-components/demo/table.md`
- Create: `.changeset/table-sticky-summary.md`

两个示例文件与两份 skill 文档**都已存在**，是更新而非新建。两份 skill 内容此前保持一致，改完必须仍然一致。

- [ ] **Step 1: 更新 sticky 示例**

在 `docs/examples/table/sticky.vue` 中追加一个使用新 API 的表格区块：

```vue
<ProTable
  :columns="columns"
  :data="data"
  :sticky="{ offsetTop: 64, offsetBottom: 0 }"
  :pagination="{ pageSize: 10 }"
  summary-position="bottom"
/>
```

并保留原有旧 API 示例，在旁边注明旧写法仍可用但已废弃。

- [x] **Step 2: 更新 summary 示例**

在 `docs/examples/table/summary.vue` 中追加两个区块。列级（日常首选）：

```vue
<script setup lang="ts">
const columns = [
  { title: '姓名', dataIndex: 'name', summary: { text: '合计' } },
  { title: '年龄', dataIndex: 'age', summary: true },
  { title: '分数', dataIndex: 'score', summary: { method: 'avg', precision: 1 } },
]
</script>

<template>
  <ProTable :columns="columns" :data="data" summary-position="bottom" />
</template>
```

表格级（多行 / 跨列合并）：

```vue
<ProTable
  :columns="columns"
  :data="data"
  summary-position="bottom"
  :summary="[
    { cells: [{ dataIndex: 'name', text: '本页合计' }, { dataIndex: 'age' }, { dataIndex: 'score' }] },
    { cells: [{ dataIndex: 'name', text: '平均' }, { dataIndex: 'age', method: 'avg', precision: 1 }] },
  ]"
/>
```

在示例说明里写明三入口优先级与「只写 summary 不写 summaryPosition 不会吸底」。

- [x] **Step 3: 更新 API 文档**

在 `docs/component/table.md` 的 ProTable Props 表中：

1. 把 `sticky` 的类型改为 `boolean | TableStickyConfig`，并新增一节列出 `TableStickyConfig` 的九个字段与默认值。
2. 新增 `summary`、`summaryPosition` 两行。
3. 给 `paginationSticky` / `horizontalScrollSticky` / `summaryFixed` 标注废弃与替代写法。
4. 在 Columns 配置表中新增 `summary` 行，注明**仅支持单行**。
5. 新增「三入口优先级」小节：插槽 > 表格 prop > 列级，互斥不合并。
6. 写明两条限制：表格级 `index` 是可见列序号会随列隐藏错位；列级「合计」标题格所在列被隐藏时字样消失。
7. 写明 `sticky: false` 只关表头栈，不影响分页与滚动条吸底。

- [x] **Step 4: 同步两份 skill**

把 Step 3 的 API 变更同步进 `.agents/skills/pro-design-components/demo/table.md` 与 `.codebuddy/skills/pro-design-components/demo/table.md`。

Run: `diff .agents/skills/pro-design-components/demo/table.md .codebuddy/skills/pro-design-components/demo/table.md`
Expected: 无输出（两份完全一致）。

- [x] **Step 5: 写 changeset**

Create `.changeset/table-sticky-summary.md`：

```md
---
'@pro-design-vue/components': minor
---

feat(table): unify page-level sticky config into a single `sticky` object and add declarative summary via `column.summary` / `summary` prop. Old `paginationSticky` / `horizontalScrollSticky` / `summaryFixed` keep working but are deprecated. Also fixes summary cell `align` being ignored and sum silently dropping rows after a non-numeric value.
```

`@pro-design-vue/docs` 已在 changeset 配置的 ignore 列表中，无需为文档单独写 changeset。

- [x] **Step 6: 全量验证**

Run: `pnpm typecheck:web && pnpm lint && pnpm test:unit`
Expected: 全部通过，单测 275 个，lint 零 warning。

Run: `pnpm build`
Expected: 构建成功，无类型报错。

- [x] **Step 7: 提交**

```bash
cd /Users/shen/Desktop/pro-design/pro-design-vue
F=(docs/component/table.md docs/examples/table/sticky.vue docs/examples/table/summary.vue .agents/skills/pro-design-components/demo/table.md .codebuddy/skills/pro-design-components/demo/table.md .changeset/table-sticky-summary.md)
git add $F && git commit -m "docs: document unified sticky config and declarative summary"
if [ -n "$(git status --porcelain -- $F)" ]; then git add $F && git commit --amend --no-edit; fi
git --no-pager status --short --untracked-files=all
```

已提交：`9459b7a docs: sync sticky/summary docs, examples, skills and changeset`

注意：文档提交会触发 stylelint 处理示例文件，耗时较长且会生成临时 `stylelint.config.ts.*.mjs`。**这些是运行时产物，会自动清理，不要中断进程或删除它们。** 若输出被截断，用 `git log --oneline -2` 与 `git status` 确认结果。

---

## 完成标准

- [x] `pnpm typecheck:web`、`pnpm lint`、`pnpm test:unit`、`pnpm build` 全部通过
- [x] 单测 275 个（原 227 + sticky 26 + summary 22）
- [ ] 浏览器实测：五元素吸附栈不重叠、固定表头互斥、小视口逐层降级、列隐藏后列级合计跟随、三入口择一与告警（浏览器实测不在本任务自动化范围内）
- [x] 旧 API 行为不变，特别是 `sticky: false` 时分页仍吸底（由既有单测覆盖）
- [x] 两份 skill 文档一致
- [x] 工作区干净，无游离的钩子格式化残留

## Self-Review 结论

**Spec 覆盖核对**：spec 3.1 归一化与 `sticky:false` 语义 → Task 2；3.2 container → Task 4；3.3 固定表头互斥 → Task 2/3；3.4 旧 API 映射 → Task 2；4.1 降级 → Task 2/4；4.2 层级 → Task 3 Step 10 + Task 10 Step 2；4.3 空数据 → Task 2；5.1 三入口 → Task 6/9；5.2 表格级类型 → Task 1；5.3 列级类型 → Task 1；5.4 规则 → Task 5/6/8；5.5 职责划分 → Task 9 Step 2；5.6 实现路径 → Task 8；6.1 改动清单 → Task 1/3/9/10；6.2 禁改范围 → 已在「仓库约定」第 6 条声明；6.3 顺序 → Task 编号即顺序；7 兼容 → Task 2 单测 + Task 11 文档；9 验证 → 各 Task 的实测步骤 + 完成标准（单测 275 = 227 + 26 + 22）；11 YAGNI → 未引入多行列级、未做混排。

**类型一致性核对**：`ResolvedSticky` / `StickyLayer` / `StickyEnv` / `NormalizedSticky` 在 Task 2 定义，Task 3 引用一致；`SummaryCtx` / `SummaryContent` / `TableSummaryConfig` / `TableSummaryCellConfig` / `TableColumnSummaryConfig` 在 Task 1 定义，Task 5/6/8 引用一致；`collectColumnSummary` 返回 `{ cells, skipped }`，Task 6 测试与 Task 9 消费一致；`pickSummarySource` 四态返回值在 Task 6 与 Task 9 一致。

**已在编写期修正的 spec 偏差**：`VueNode` 类型不存在（改为 `SummaryContent = VNode | string | number`）；`useResizeObserver` 来自 `@vueuse/core` 而非项目自有 hook；`sticky: false` 语义未定义（已补 spec 3.1 并按兼容优先实现）；底部栈高度须用 `bottomSummaryHeight` 而非含顶部的 `summaryHeight`。