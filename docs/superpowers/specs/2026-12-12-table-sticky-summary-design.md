# ProTable 吸顶吸底 API 收敛与总结栏声明式配置

日期：2026-12-12
状态：设计已确认，待实现

## 1. 背景与问题

ProTable 当前的吸附能力由三个互不相干的 prop 表达，且实现内部彼此耦合。经代码核查，确认存在六个问题：

| # | 问题 | 证据 |
|---|---|---|
| 1 | 三个 prop 割裂但实现耦合 | `XScroll.tsx` 需读取 `paginationSticky` 与分页高度才能算自身偏移 |
| 2 | 命名与偏移字段不统一 | `sticky` 无前缀，另两个带前缀；偏移分别叫 `offsetHeader` 与 `offsetBottom` |
| 3 | 布尔与对象能力不对等 | `sticky: true` 无法表达 `topSummary`，必须改写为对象形式 |
| 4 | 职责重叠 | 顶部总结栏吸顶藏在 `sticky.topSummary`，总结栏位置在 `summaryFixed`，两个 prop 管同一件事 |
| 5 | 能力缺口 | 底部总结栏不支持吸底；`summaryFixed` 名为 fixed 实际仅表示表体内位置，`true` 隐式变 `'bottom'` |
| 6 | 总结栏必须写组件 | 一个「合计」需 6~10 行模板，且要自行计算 `index`（选择列/展开列会造成偏移） |

另有三个既有缺陷，本次一并修正：

- `Summary/Cell.vue` 声明了 `align` prop，但 `cellClass` / `cellStyle` / 模板中从未使用，传入无效果。
- `Summary/Cell.vue` 的 sum 聚合遇到非数值即 `break`，返回已累加的**部分和**，既不报错也不跳过，导致合计静默少算。
- `config-provider/src/typing.ts` 中全局 `summaryFixed?: boolean` 被窄化为布尔，无法配置 `'top'` / `'bottom'`。

## 2. 已确认的关键决策

| 决策项 | 结论 |
|---|---|
| 吸附容器 | 支持自定义容器。经核查整套吸附是纯 CSS `position: sticky`，无 window 监听与视口计算，容器场景本已天然可用，故 `container` 定位为**校验**而非开关 |
| 总结栏形式 | 三入口：列级 `column.summary`（单行极简）、表格级 `summary`（多行/合并）、`#summary` 插槽（完全自定义） |
| 三入口关系 | 优先级 **插槽 > 表格 prop > 列级**，互斥不合并，只用一个；低优先级被忽略时 `devWarning` once |
| 列级能力边界 | **仅单行**，不支持多行数组。多行需求走表格 prop |
| sticky 收敛形态 | 方案 A：单一 `sticky` 对象统管五个元素 |
| 总结栏数组语义 | 方案 A：数组元素恒为「行对象」，单行可省数组 |
| `topSummary` 默认值 | `true`（行为修正） |
| `bottomSummary` 默认值 | `true`（配套第 4 节八条保障） |

## 3. sticky API

```ts
sticky?: boolean | TableStickyConfig

interface TableStickyConfig {
  /** 声明滚动容器，用于校验祖先链是否真的可滚动；不传则自动探测 */
  container?: string | HTMLElement | Ref<HTMLElement | undefined> | (() => HTMLElement | undefined)
  /** 顶部偏移，默认 0 */
  offsetTop?: number
  /** 底部偏移，默认 0 */
  offsetBottom?: number
  header?: boolean
  topSummary?: boolean
  bottomSummary?: boolean
  pagination?: boolean | { offset?: number }
  /** 位置由分页栈推导，不支持独立偏移 */
  scrollbar?: boolean
  /** @deprecated 使用 offsetTop */
  offsetHeader?: number
}
```

### 3.1 吸附栈与偏移

偏移逐级自动叠加，用户不再手工计算。`sticky: true` 等价于下表全默认，布尔与对象能力对等。

| 元素 | 默认 | 实际偏移 |
|---|---|---|
| `header` | `true` | `top = offsetTop` |
| `topSummary` | `true` | `top = offsetTop + 表头高` |
| `bottomSummary` | `true` | `bottom = offsetBottom + 分页栈高 + 滚动条高` |
| `scrollbar` | `true` | `bottom = offsetBottom + 分页栈高` |
| `pagination` | `true` | `bottom = offsetBottom + pagination.offset` |

顶部栈自上而下为 `header → topSummary`，底部栈自下而上为 `pagination → scrollbar → bottomSummary`。

**`sticky: false` 的语义**：只关闭 `header` / `topSummary` / `bottomSummary`，**不影响** `pagination` 与 `scrollbar`。原因是这两个元素在旧 API 里由 `paginationSticky` / `horizontalScrollSticky` 独立控制且默认 `true`，旧 `sticky: false` 仅关表头。若让 `false` 连带关闭它们，所有写了 `sticky: false` 的存量表格都会失去分页吸底，属破坏性变更。需要全关时显式写 `sticky: { pagination: false, scrollbar: false, header: false }`。

### 3.2 container 的职责

`container` 不改变定位实现。它的唯一作用是校验：沿祖先链检查声明的容器是否真正可滚动，若存在 `overflow: hidden` 等非滚动祖先导致 sticky 静默失效，则通过 `devWarning` 提示。

不传 `container` 时不做任何告警。自动探测无法区分「故意不滚动」与「配置失误」，贸然告警会对大量正常用法误报。校验只在用户显式声明容器、即表达了明确意图时进行。

### 3.3 生效前提

设置 `height` / `scroll.y` / `maxHeight` / `auto-height` 时表体内部滚动，整个 `sticky` 失效（沿用既有 `hasScrollY` 判定）。全屏态（`counter.hasFullScreen`）下偏移归零，与分页/滚动条现有口径一致。

## 4. bottomSummary 默认 true 的八条保障

底部总结栏默认吸底会浮于数据行之上，必须同时满足以下八条，缺一即出问题：

| # | 保障 | 机制 |
|---|---|---|
| 1 | 三层不重叠 | 底部栈偏移逐级累加，复用既有 `bottomPaginationHeight` / `scrollBarSize` |
| 2 | 固定表头时失效 | `hasScrollY` 为真则整个 `sticky` 关闭，总结栏回到表体底部常驻 |
| 3 | 全屏时偏移归零 | `counter.hasFullScreen`，用户偏移归零但元素仍吸附、底部栈高仍叠加 |
| 4 | 空数据不吸附 | `isEmpty` 时不施加 sticky，避免空表下方悬一条合计 |
| 5 | 分页置顶或关闭 | `pos.bottom` 为空时底部栈不含分页高度，避免凭空留白 |
| 6 | 横向滚动同步 | 复用既有 `useHScrollSync` + `summaryViewportRef`，吸底后仍与表体左右联动 |
| 7 | 吸附态层级 | 吸附时给总结栏内联 `z-index: 7`，高于表体、低于滚动条 8，不依赖 DOM 顺序兜底 |
| 8 | 小视口自动降级 | 见下 |

### 4.1 小视口降级

分页约 55px + 滚动条约 15px + 总结栏约 47px ≈ 117px。视口 300px 时占 39%，200px 时占 58%，表格几乎不可用。纯 CSS sticky 无法感知此情况，故引入测量：

- 「可视高」定义：声明了 `container` 时取该容器的 `clientHeight`，否则取 `window.innerHeight`。
- 用 `@vueuse/core` 的 `useResizeObserver` 监听可视高（`Body.vue:19` 已在用同一 API）；底部栈总高由既有响应式数据 `bottomPaginationHeight` / `scrollBarSize` / `summaryHeight` 相加得出，无需新增测量。
- 栈高超过可视高 **50%** 时，自上而下逐层放弃吸底：先 `bottomSummary`，再 `scrollbar`，`pagination` 保底。逐层判定，每放弃一层后重算剩余栈高，够用即停。
- 降级仅取消吸附，元素仍在正常流中，不丢内容。
- 测量置于 `onMounted` 之后，避免 SSR 报错。

这是默认全开换来的代价：吸附原本纯 CSS，此处新增少量 JS 测量。

### 4.2 现有层级参考

| 元素 | z-index |
|---|---|
| `.pro-table-summary` | 3（`table.less:122`） |
| `.pro-table-horizontal-scroll` | 4，吸附时内联 8 |
| `.pro-table-pagination-wrap` | 11，吸附时内联 9 |
| 表体固定列单元格 | 3 |

底部总结栏与固定列同为 3，原本靠 DOM 顺序取胜；保障 7 改为显式层级，不再依赖顺序。

## 5. 总结栏声明式配置

### 5.1 三入口与优先级

| 入口 | 适用场景 | 定位方式 |
|---|---|---|
| 列级 `column.summary` | 单行合计，日常首选 | 列自身，无需解析 |
| 表格 `summary` prop | 多行、跨列合并、集中可读 | `columnKey` / `dataIndex` / `index` |
| `#summary` 插槽 | 完全自定义 | 手写 `SummaryCell` |

优先级 **插槽 > 表格 prop > 列级**，三者互斥，不合并、不混排，只生效一个。

- 判定依据：`slots.summary` 存在即视为使用插槽（即使渲染为空）；否则 `summary` prop 非空即用 prop；否则收集列级配置。
- 被忽略的低优先级配置须 `devWarning` once 指出，避免静默丢弃难以排查。
- 不合并的理由：两套定位与布局规则混排会产生无法解释的占位格与合并结果。

### 5.2 表格级类型

```ts
summary?: TableSummaryConfig | TableSummaryConfig[]

interface TableSummaryConfig {
  key?: Key
  cells: TableSummaryCellConfig[]
}

interface TableSummaryCellConfig {
  columnKey?: Key        // 定位优先级 1
  dataIndex?: DataIndex  // 定位优先级 2
  index?: number         // 定位优先级 3，兜底
  colSpan?: number
  align?: AlignType
  text?: SummaryContent                             // 静态内容
  method?: 'sum' | 'avg' | 'count' | 'max' | 'min'  // 默认 sum
  value?: (ctx: SummaryCtx) => number | string      // 自定义计算
  render?: (ctx: SummaryCtx) => SummaryContent      // 自定义渲染，最高优先级
  precision?: number
  prefix?: string
  suffix?: string
}

interface SummaryCtx {
  column: FinallyColumnType
  total: number              // 已按 method 算好
  data: DefaultRecordType[]  // 当前页
}

// 仓库内无 VueNode 类型，用 vue 的 VNode 联合原始值
type SummaryContent = VNode | string | number
```

数组元素恒为行对象，单行可省略数组：

```js
// 一行
summary: { cells: [{ index: 0, text: '合计' }, { dataIndex: 'age' }, { dataIndex: 'score', method: 'avg', precision: 1 }] }
// 多行
summary: [{ cells: [...] }, { cells: [...] }]
```

### 5.3 列级类型

```ts
// ColumnType 新增
summary?: boolean | TableColumnSummaryConfig

// 定位由列自身决定，故剔除三个定位字段
type TableColumnSummaryConfig = Omit<TableSummaryCellConfig, 'columnKey' | 'dataIndex' | 'index'>
```

`summary: true` 等价于 `{ method: 'sum' }`，聚合取该列自身 `dataIndex`。日常一行合计：

```js
columns: [
  { title: '姓名', dataIndex: 'name', summary: { text: '合计' } },
  { title: '年龄', dataIndex: 'age', summary: true },
  { title: '分数', dataIndex: 'score', summary: { method: 'avg', precision: 1 } },
]
```

列级**仅支持单行**。多行需求改用表格 prop 的行对象数组；列级不引入数组形态，避免「该列的第 N 行」这种列优先转置语义与跨行合并冲突规则。

### 5.4 规则

两个声明式入口共用：

| 项 | 规则 |
|---|---|
| 内容优先级 | `render` > `value` > `method` > `text` |
| 聚合范围 | `pageData`（当前页），与现状一致；远程全量合计请用 `value` / `text` 接服务端结果 |
| 非数值处理 | **跳过**而非中断，`count` 只计有效数值 |
| 无定位信息 | 视为纯展示格，忽略 `method`，按 `text` 渲染（如「合计」标题格） |
| `align` | 落到 `text-align`，同时修好组件版 |

表格级专有：

| 项 | 规则 |
|---|---|
| 定位优先级 | `columnKey` > `dataIndex` > `index`。三者皆缺、定位不到、或 `index` 越界均视为定位失败，`devWarning` 并跳过该格。越界必须拒绝，否则 `SummaryCtx.column` 承诺的非空契约不成立 |
| `index` 稳定性 | `index` 是**可见列序号**，列隐藏或排序后会指向别的列且无提示。仅适合列固定不变的场景，推荐 `dataIndex` / `columnKey` |

列级专有：

| 项 | 规则 |
|---|---|
| 定位 | 直接取 `column.columnIndex`，不解析 key |
| 隐藏 / 排序 / 固定 | **自动跟随**。`useColumns.ts:334` 对 `hidden` 列 `break`，`allColumns` 只含可见列，配置随列剔除而消失，序号自动重算 |
| colSpan 冲突 | 按 `columnIndex` 升序遍历，被前序 `colSpan` 覆盖的列忽略其配置并 `devWarning`。与 `Row.vue` 现有 `startIndex` 推进逻辑同构 |
| 无 `dataIndex` 且无 `text` | 视为空展示格并 `devWarning`（如操作列误写 `summary: true`） |
| 标题格限制 | 「合计」字样配在某列上，该列被隐藏则字样消失。此为列级固有限制，不额外加 API；表格 prop 用 `index: 0` 有同样问题 |

### 5.5 职责划分

三者正交，不再重叠：

- `column.summary` / `summary`：内容。
- `summaryPosition`：表体内位置，`'top' | 'bottom'`，替代 `summaryFixed`，`true → 'bottom'` 映射保留。
- `sticky.topSummary` / `sticky.bottomSummary`：页面级吸附。

`summaryPosition` 默认 `undefined`，语义与现有 `summaryFixed` 未设置时一致：总结栏位于表体内部（`position: absolute; bottom: 0`）。

因此只写内容配置（列级或表格级）而不写 `summaryPosition` 时，总结栏在表体内部，`sticky.bottomSummary` 无从生效。要让声明式合计吸底，需显式写 `summaryPosition: 'bottom'`。这一约束沿用既有语义，不新增隐式行为，两个入口一致。

### 5.6 实现路径

两个声明式入口都渲染为现有 `SummaryRow` + `SummaryCell` 组件树，走与插槽完全相同的注册与布局链路。`Row.vue` 通过子 Cell 的 `updateCell(id, index, colSpan)` 收集后统一计算 fixed 分区、占位格与宽度，这套逻辑全部复用，不重写布局。

- 表格级：按配置的定位字段解析出 `index` 后生成 Cell。
- 列级：遍历 `allColumns`（已只含可见列），以 `column.columnIndex` 作 `index` 生成 Cell，按 5.4 的 colSpan 冲突规则跳过被覆盖列。

`SummaryCell` 的 `index` prop 直接接收序号，不再经 `columnKeyIndexMap` 二次解析。

注意 `SummaryCellConfig`（`context/SummaryContext.ts`）是内部布局产物（width / style / fixed / order），与新增的用户配置类型 `TableSummaryCellConfig` 是两回事，不可混用。

## 6. 内部架构

核心手法：新增两个纯函数模块作为唯一计算源，组件只消费结果。这既消除了三个消费方各自算偏移的耦合，也让逻辑可在项目现有测试栈中验证。

| 新增模块 | 职责 |
|---|---|
| `table/src/utils/resolveSticky.ts` | 新旧 API 归一化 + 优先级合并 + 五元素偏移叠加 + 小视口降级判定 |
| `table/src/utils/resolveSummary.ts` | 三入口择一 + 配置归一化 + 表格级定位解析 + 列级收集与 colSpan 冲突剔除 + 五种聚合（含非数值跳过） |

### 6.1 改动清单

| 文件 | 改动 |
|---|---|
| `components/interface.ts` | 新增 `TableStickyConfig` / `TableSummaryConfig` / `TableSummaryCellConfig` / `TableColumnSummaryConfig`；`ColumnType` 新增 `summary`；扩展 `sticky`；新增 `summary` / `summaryPosition`；旧 prop 与 `HeaderSticky` / `BottomSticky` 标 `@deprecated` |
| `components/InteralTable.vue` | 接入 `resolveSticky`，替换 `mergedSticky` / `bottomPaginationStyle`；三入口择一判定（含 `slots.summary` 存在性）后转组件树；`mergedSummaryFixed` 改为 `mergedSummaryPosition` |
| `components/Header/Header.vue` | 读 `offsetTop`，不再自行解析 `offsetHeader` |
| `components/AutoHeightHeader/Header.vue` | 同步 |
| `components/Body/Body.vue` | 顶/底总结栏偏移统一取自计算源；渲染择一后的组件树 |
| `components/Scrollbar/XScroll.tsx` | 移除对 `paginationSticky` 与分页高度的直接读取 |
| `components/Summary/Cell.vue` | `align` 落地；聚合改走纯函数 |
| `components/context/TableContext.ts` | 上下文类型随之更新 |
| `config-provider/src/typing.ts` | 修正 `summaryFixed` 窄化，补 `sticky` / `summary` / `summaryPosition` 全局默认 |
| `theme-chalk/src/table/table.less` | 吸附态层级、降级 class |
| 文档与两处 skill | 属性表、示例、迁移说明 |

### 6.2 明确不动

`useColumns.ts` / `fixUtil.ts` / `HeaderCell.vue` / `HeaderExtraCell.vue` / `supportSticky.ts` 中的 `StickyOffsets` 属于固定列左右偏移，与页面级吸附无关，改动会破坏固定列。

列级方案所需的 `columnIndex` 与 `hidden` 过滤是 `useColumns.ts` 的既有行为（第 334 行 `break`、第 477 行写入 `columnIndex`），直接复用，该文件无需改动。

### 6.3 实现顺序

两块改动共享 `InteralTable.vue` / `Body.vue` 等同批文件，拆开并行会互相冲突，故按单一计划顺序推进：

1. `resolveSticky.ts` 纯函数 + 单测（不接组件，可独立验证）。
2. sticky 接入五个消费方，旧 API 映射与废弃提示，浏览器实测吸附栈。
3. 小视口降级测量。
4. `resolveSummary.ts` 纯函数 + 单测（含三入口择一与列级收集）。
5. 两个声明式入口渲染为组件树，`align` 与聚合缺陷修正。
6. 全局配置类型、样式、文档与两处 skill 同步。

第 5 步依赖第 2 步的偏移计算源，不可提前。

## 7. 兼容与废弃

合并优先级：**实例新字段 > 实例旧 prop > 全局配置 > 默认值**。

实例与全局须分开取值，不可先把两者折叠成一个配置对象再逐字段取——否则全局的新字段会压过实例的旧 prop。迁移期恰恰存在「全局配了新 API、个别表格仍写旧 prop」的用法，此时必须实例优先。

| 旧写法 | 新写法 | 迁移成本 |
|---|---|---|
| `sticky: true / false` | 同名 | 零改动 |
| `sticky: { offsetHeader: 64 }` | `offsetTop` | 零改动，别名保留 |
| `sticky: { topSummary: true }` | 同名 | 零改动 |
| `paginationSticky` | `sticky.pagination` | 映射 + 废弃 |
| `horizontalScrollSticky` | `sticky.scrollbar` | 映射 + 废弃 |
| `summaryFixed` | `summaryPosition` | 映射，`true → 'bottom'` |

废弃手段沿用项目既有约定（参见 `FilterDropdown.vue` 对 `filterDropdownVisible` 的处理）：类型上 `@deprecated` JSDoc + 运行时 `devWarning` once，不新增工具函数。

时间表（项目用 changeset 管理，无根 version）：

- **本次 minor**：新 API 上线，旧 API 全部保留可用并给出废弃提示。
- **下个 major**：移除 `paginationSticky` / `horizontalScrollSticky` / `summaryFixed` / `sticky.offsetHeader`。

## 8. 行为变更

以下两项是既有用户可感知的变化，须在 CHANGELOG 中列为 behavior change 而非单纯 feature：

1. `sticky: true` 或对象形式下，顶部总结栏现在默认跟随表头吸顶。此前表头钉住而总结栏滚走，属缺陷修正。
2. `summaryFixed: 'bottom'`（含 `true`）的底部总结栏由「跟随滚动、滚到表格末尾才可见」变为默认常驻视口底部。写法零改动，但视觉变化明显。

## 9. 验证方案

现状：table 有 25 个测试文件，**零个覆盖 sticky 或 summary**。本次为默认值行为变更，必须补齐护栏。项目测试栈为 `node:test` + `node:assert/strict` 的纯函数单测，不挂载 DOM，这也是把计算抽为纯函数的直接动因。

| 层次 | 内容 |
|---|---|
| 纯函数单测（新增 2 个文件） | 新旧优先级、`sticky: true` 展开、五元素偏移叠加、分页关闭/置顶、降级阈值、`sum/avg/count/max/min`、非数值跳过、表格级三种定位优先级、**三入口择一（插槽 > prop > 列级）**、**列级 `summary: true` 展开**、**列级 colSpan 冲突剔除**、**列级随隐藏列剔除** |
| 静态检查 | `pnpm typecheck:web`、`pnpm lint`（`--max-warnings 0`） |
| 浏览器实测 | 三层栈不重叠、固定表头互斥、自定义容器、`overflow: hidden` 祖先告警、小视口降级、横向同步、空表、**列设置隐藏/排序后列级合计跟随** |
| 回归 | table 全部示例 + form / query-filter / page / layout |

## 10. 风险

| 风险 | 应对 |
|---|---|
| 默认全开改变存量视觉 | 列入 CHANGELOG behavior change |
| 降级引入 JS 测量 | 置于 `onMounted` 后，避免 SSR 报错 |
| `summary` prop 与 `#summary` 插槽同名，且新增列级同名配置 | 三入口择一由单测兜住，被忽略配置必须告警 |
| 列级「合计」标题格随列隐藏消失 | 列级固有限制，文档明示；需要稳定标题请改用表格 prop 的 `columnKey` 定位 |
| 误改固定列 `StickyOffsets` | 第 6.2 节明确划出禁改范围 |

## 11. 不做的事（YAGNI）

- 不引入 DOM 测试栈，吸附的实际视觉效果由浏览器实测覆盖。
- 不加 cell 级 `scope: 'page' | 'all'`。远程全量合计用 `value` / `text` 接服务端结果即可。
- 列级 `column.summary` 不支持多行数组，多行走表格 prop，避免列优先转置与跨行合并冲突规则。
- 不做三入口的混排或合并，只生效优先级最高的一个。
- 不重写总结栏布局逻辑。