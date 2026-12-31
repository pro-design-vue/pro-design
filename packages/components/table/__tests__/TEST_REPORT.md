# ProTable 表格组件全量深度测试报告

- 测试对象：`packages/components/table`（ProTable 组件，源码 159 文件：68 组件 / 25 hooks / 47 utils / 4 license）
- 测试环境：Node v22.23.5 / pnpm 10.34.9 / `tsx --test` / `jsdom` + 自定义 `.vue` 即时编译与手动帧队列
- 测试日期：2026-12-23
- 执行命令：`pnpm run test:unit`、`pnpm run test:perf`、`eslint --max-warnings 0`（新增文件）

## 1. 总体结论

| 项目                                 | 结果                                             |
| ------------------------------------ | ------------------------------------------------ |
| 全量单元测试（含其他包）             | **533 / 533 通过**，0 失败                       |
| 表格组件单元测试                     | **469 / 469 通过**（45 个测试文件）              |
| 性能基准测试                         | **21 / 21 通过**（ProTable 15 项、ProForm 6 项） |
| 新增组件级集成测试                   | **20 / 20 通过**（真实挂载 ProTable）            |
| 新增功能回归测试（可编辑/过滤/排序） | **4 / 4 通过**                                   |
| 新增核心 hooks 深度测试              | **19 / 19 通过**                                 |
| 新增运行时工具测试                   | **8 / 8 通过**                                   |
| 新增深度性能基准                     | **7 / 7 通过**                                   |
| ESLint（新增/修改文件）              | **0 error / 0 warning**                          |

功能层面未发现失败用例；性能层面已修复**虚拟滚动逐行滚动掉帧**（滚 1 行 56.06ms → 2.60ms，21.6x，落入 16.7ms 帧预算）。整屏大跨度跳跃仍需重建整窗 324 格（~49.7ms），属一次性全量渲染成本。

## 2. 本次新增测试（补齐既有缺口）

既有 418 个表格测试全部为纯函数 / hook 单测，缺少组件挂载、expose、受控联动与运行时链路验证。本次新增 4 个测试文件（46 个功能用例 + 7 个性能基准），并完善了测试环境：

| 文件                                     | 用例数 | 覆盖范围                                                                                                                                                                                                                                                                                                               |
| ---------------------------------------- | -----: | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `integration-protable.test.ts`           |     20 | 真实挂载 ProTable：列头/数据渲染、title/subTitle/footer、bodyCell/headerCell/emptyText 插槽、静态导出成员、23 个 expose 方法、clearDataSource、request 生命周期（首次/params/reload/onLoad/loading/success=false/onRequestError/manual）、行选择与 Alert、可编辑 expose、summary、columnsState、scrollTo、查询表单联动 |
| `hooks-deep.test.ts`                     |     19 | `useCal`（行位置/行高/虚拟窗口/动态行高）、`useData`（切片与上限、稳定槽位行回收）、`useFlattenRecords`（树形展开/keyEntities/disabled/row 展开）、`useKVMap`、`useContainer`（列状态与持久化）、`useSelection`（单选/全选/反选/清空）、`useColumnWidthByString`、横/纵滚动同步、`useAutoScroll`                       |
| `runtime-utils.test.ts`                  |      8 | `searchColumns`、`columnSort`、`flatColumnsHandle`、`binSearchStartIndex`、`LRUCache`、`stableComputed`/`shallowEqual`、`clampColumnResizeWidth`、`useTooltip`                                                                                                                                                         |
| `integration-feature-regression.test.ts` |      4 | 性能优化后可编辑/过滤/排序/valueEnum 功能回归（含数据整体替换触发槽位重映射）                                                                                                                                                                                                                                          |
| `perf/perf-deep.perf.test.ts`            |      7 | 50k 行筛选/排序、10k×8 汇总聚合、10k 格 valueType 格式化、10k key 全选联动、200 列归一化、xVirtual+可编辑列滚动帧                                                                                                                                                                                                      |
| `perf/perf-env.ts`（基础设施修复）       |      — | 修正 `.tsx` 编译（经典 h 工厂、消除 Vue 3 不存在的 `createElement` 导入）、支持 `v-slots` 转 VNode slots、补齐 jsdom 全局事件与 `matchMedia`、为 JSDOM 设置 `url` 以启用 `localStorage`                                                                                                                                |

## 3. 功能覆盖矩阵

| 功能域                                    | 覆盖情况                                       | 主要测试文件                                                                                                                                                                                                                |
| ----------------------------------------- | ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 请求 / 加载 / 轮询 / 取消 / 请求键        | 已覆盖（含组件级联动）                         | `fetch-data.test.ts`、`request-key.test.ts`、`integration-protable.test.ts`                                                                                                                                                 |
| 查询表单 / 工具栏 / Alert / Card          | 已覆盖（表单提交联动、工具栏渲染、Alert 显隐） | `integration-protable.test.ts`、`option-search.test.ts`                                                                                                                                                                     |
| 列生成 / 列状态 / 列宽 / 列设置           | 已覆盖（含持久化与隐藏列渲染）                 | `column-key.test.ts`、`column-width.test.ts`、`children-to-columns.test.ts`、`default-column-key-map.test.ts`、`hooks-deep.test.ts`、`integration-protable.test.ts`                                                         |
| 筛选（15 种 fieldType、受控、别名）       | 已覆盖                                         | `filter-type.test.ts`、`filter-field.test.ts`、`filter-api-unify.test.ts`、`filter-sort-controlled.test.ts`、`filter-sort-deep.test.ts`、`perf/filter.perf.test.ts`                                                         |
| 排序（单/多列、方向循环、受控）           | 已覆盖                                         | `sorter.test.ts`、`sorter-api-unify.test.ts`、`perf/sorter.perf.test.ts`                                                                                                                                                    |
| 分页                                      | 已覆盖                                         | `pagination.test.ts`、`integration-protable.test.ts`                                                                                                                                                                        |
| 虚拟滚动 / 行高 / 滚动同步 / 横向虚拟     | 已覆盖（含真实 hook 与渲染层）                 | `virtual.test.ts`、`hooks-deep.test.ts`、`runtime-utils.test.ts`、`perf/virtual-scroll.perf.test.ts`、`perf/perf-deep.perf.test.ts`                                                                                         |
| 行选择 / 树形展开 / key 映射              | 已覆盖（含全选反选与父子联动）                 | `row-selection-click.test.ts`、`hooks-deep.test.ts`、`integration-protable.test.ts`                                                                                                                                         |
| 可编辑 / 校验 / value-type / 格式化       | 已覆盖                                         | `editable*.test.ts`（9 个）、`editor-value-props.test.ts`、`add-edit-row.test.ts`、`single-active.test.ts`、`form-model.test.ts`、`form-validator.test.ts`、`value-type.test.ts`                                            |
| 汇总行 / Sticky / 列复制 / Tooltip / 省略 | 已覆盖（含运行时汇总渲染）                     | `resolve-summary.test.ts`、`resolve-sticky.test.ts`、`resolve-column-copy.test.ts`、`copy-value.test.ts`、`cell-ellipsis.test.ts`、`tooltip-overlay-style.test.ts`、`runtime-utils.test.ts`、`integration-protable.test.ts` |
| 行拖拽工具 / License / 性能诊断           | 已覆盖（工具与 hook 层）                       | `row-drag-util.test.ts`、`hooks-deep.test.ts`                                                                                                                                                                               |

仍以 jsdom 与 null-renderer 为主的**未自动化覆盖项**：真实浏览器像素布局下的列拖拽手柄（`Drag/useColumnDragHandler.ts`）、行拖拽视觉交互（`RowHandler.vue`）、列设置弹窗拖拽排序、15 种筛选下拉控件 DOM 交互、密度/全屏按钮点击、查询表单输入事件。建议后续以 Playwright E2E 补齐真实交互链路。

## 4. 性能基准数据

所有耗时为本地实测，预算用于拦截数量级退化；`test:perf` 共 21 项全部通过。

### 4.1 虚拟滚动计算层（100,000 行 × 12 列）

| 指标                                               | 实测                         | 预算/结论                                     |
| -------------------------------------------------- | ---------------------------- | --------------------------------------------- |
| 首屏装配（flatten + 列归一化 + 行位置 + 窗口切片） | min 201.68ms / avg 1079.30ms | 通过                                          |
| 滚动一帧（索引计算 + 切片 + allCellProps）         | avg 0.80ms / min 0.31ms      | 通过，与总行数无关（5k=0.31ms vs 20w=0.38ms） |

### 4.2 单元格渲染层（真实组件树，null-renderer，26 行 × 12 列 = 324 格）

| 指标                       | 实测                                                                     | 结论                                                                  |
| -------------------------- | ------------------------------------------------------------------------ | --------------------------------------------------------------------- |
| 首屏挂载                   | 258.40ms（312 格，1118 元素/3865 插入/6942 prop patch）                  | 通过                                                                  |
| 滚动一帧中位数（整屏跳跃） | **49.66ms（约 20fps）**                                                  | 整窗 324 格全量更新；回归护栏 90ms 内                                 |
| 复用行（1px 微调）         | 0.01ms                                                                   | 行/单元格复用有效                                                     |
| **滚 1 行 vs 整屏重建**    | **2.60ms vs 49.48ms（312 格）**                                          | **优化前 56.06ms vs 55.64ms → 滚 1 行提速 21.6x，落入 16.7ms 帧预算** |
| 滚 1 行每帧回调            | `customCell` 12、`customRender` 1、`valueEnum` 1、`editableFieldProps` 1 | 优化前 `valueEnum`/`editableFieldProps` 均为 27 次（整窗重复求值）    |
| 单格重建成本               | 158.6µs/格；6 列 126.3µs/格、24 列 71.7µs/格                             | 耗时随列数近似线性（2.27x vs 4.00x 格数）                             |

### 4.3 深度性能基准（新增）

| 场景                      | 规模                      |          实测 avg |       预算 | 结果 |
| ------------------------- | ------------------------- | ----------------: | ---------: | ---- |
| 多条件前端筛选            | 50k 行 × 2 列             |            8.02ms |      100ms | 通过 |
| 默认排序重算              | 50k 行                    |           17.73ms |      200ms | 通过 |
| 汇总聚合 sum/avg          | 10k 行 × 8 列             |           10.51ms |      100ms | 通过 |
| valueType 多类型格式化    | 10k 格                    |           79.77ms |      500ms | 通过 |
| 全选联动 conductCheck     | 10k key                   |            1.29ms |       30ms | 通过 |
| 列生成与 key 归一化       | 200 列                    |            0.47ms |       20ms | 通过 |
| xVirtual + 可编辑列滚动帧 | 窗口 216 格、可视 9/24 列 | 32.81ms（中位数） | 100ms 护栏 | 通过 |

### 4.4 性能优化实施与收益（第二轮）

| 改动                                                                                                                           | 文件                                                                                   | 收益 / 说明                                                                                                                                                                     |
| ------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **稳定槽位行回收**：窗口平移时留存行保持原下标，仅新进入行复用离开窗口的槽位；替换原 `isOrderChanged` 一变就清空整张映射的逻辑 | `src/hooks/useData.ts`                                                                 | 滚 1 行 **56.06ms → 2.60ms（21.6x）**，每帧 `valueEnum`/`editableFieldProps` 求值 **27 → 1** 次；`BodyRows.vue` 以下标为 key、行按绝对 `pos` 定位，槽位稳定使未变化行跳过 patch |
| `normalizeDisplayOptions` 引用级 WeakMap 缓存                                                                                  | `src/utils/valueType.ts`                                                               | 静态数组 `valueEnum` 免于每格重复归一化，纯函数记忆化                                                                                                                           |
| `useIntl(context?)` 复用已注入的 config context，避免单元格内重复 `inject`；`recordIndexs` 复用                                | `src/components/config-provider/src/useIntl.ts`、`src/components/Body/BodyTextCell.ts` | 每格少一次 `inject` 与一次 `getIndexsByKey`                                                                                                                                     |
| 收紧回归护栏并新增帧预算断言                                                                                                   | `perf/cell-render.perf.test.ts`                                                        | 整屏护栏 150ms → 90ms；新增「滚 1 行 < 16.7ms」与行级缓存回调次数断言                                                                                                           |

**功能回归验证**：`pnpm run test:unit` 533/533、`pnpm run test:perf` 21/21；可编辑、过滤、排序、valueEnum 的组件级回归测试 4/4 通过，覆盖排序/过滤默认值、编辑态调用、数据整体替换触发槽位重映射。

## 5. 发现的问题与风险

1. **【性能·已优化】虚拟滚动逐行滚动掉帧（根因已修复）**：原 `useData` 在窗口平移 1 行时清空整张槽位映射，导致 26 行全部重建（56.06ms/帧 ≈ 18fps，`valueEnum`/`editableFieldProps` 整窗重复求值）。改为稳定槽位行回收后，滚 1 行降至 2.60ms（21.6x，满足 16.7ms 帧预算）。残余成本仅在**一帧跨整屏**（窗口 324 格全部为新记录，必须全量渲染，49.66ms）；如需进一步压低该场景，需引入 DOM 级单元格回收，但改动面大、对可编辑/拖拽风险高，本次未实施。
2. **【健壮性·中】`Summary/Declarative.tsx` 对畸形 `summary` 配置缺少防御**：`summary` prop 声明允许对象/数组，但当传入对象缺少 `cells` 字段时，`normalizeSummaryRows` 未归一化，`Declarative.tsx` 直接执行 `row.cells.map` 抛出 `TypeError`。建议在 `normalizeSummaryRows` 或 `Declarative.tsx` 增加结构校验与 `devWarning` 容错。
3. **【行为记录·低】`useCal.removeRowHeight` 不回退已缓存行高**：调用后 `autoRowHeightsMap` 中的登记被删除，但 `currentRowHeights` 中的测量值保留，行高维持上一次自动测量值而非恢复默认。如业务依赖"移除即恢复默认"，需显式清理 `currentRowHeights`。
4. **【测试环境·已修复】**：既有 `perf-env.ts` 的 `.tsx` 编译注入 Vue 3 不存在的 `createElement`，且 `@vue/babel-plugin-jsx` 的 `v-slots` 语法未转换，导致 ProTable 无法真实挂载、插槽测试失真。本次已改为经典 `h` 工厂 + `v-slots` 转 children 并补齐 jsdom 全局对象/URL；现有性能基准复测无回归。

## 6. 后续建议

- 以 Playwright 补充真实浏览器 E2E，覆盖拖拽排序、列宽调整、筛选下拉、密度/全屏与表单输入等 DOM 交互。
- 如需优化「一帧跨整屏」的大跨度跳转场景，评估 DOM 级单元格回收；同时可将 `cell-render.perf.test.ts` 整屏回归护栏从 90ms 逐步收紧。
- 为 `summary` 入口增加非法配置单测，防止运行时崩溃。
