# 可编辑表格单元格单激活模式设计

日期：2026-12-04

## 背景

当前可编辑表格在 cell 模式下，若列配置 `defaultEdit: true` 或 `keepEdit: true`，所有单元格都会常驻渲染 `BodyEditCell`（真实表单项组件）。当表格有几十行、十几列时，一次性挂载数百个表单组件，输入时会触发大量 computed/watch 扇出，导致明显卡顿。

期望：提供一种"单激活"策略，让大批量单元格默认保持普通渲染，仅在用户点击/双击某个单元格时，该单元格才切换为表单项；校验失败的单元格保持编辑态直到修正通过，期间仍可激活其他单元格。

## 目标

- 大幅减少同时挂载的表单组件数量，消除大批量可编辑单元格的卡顿。
- 保持"每个单元格自己负责自己"的语义：激活后自检，失焦自检，通过则退出，失败则保持。
- 不影响现有 `cell` / `row` 模式的默认行为与 `defaultEdit` / `keepEdit` 语义（除非显式开启新开关）。

## 非目标

- 不改变 row 模式的编辑与保存流程。
- 不改变 `validateAll()` 的提交校验覆盖范围。
- 不实现"新单元格主动关闭旧单元格"的集中式调度。

## 设计

### 1. 配置

`TableEditableConfig` 新增：

```ts
singleActive?: boolean
```

- 仅 `mode: 'cell'` 生效；`mode: 'row'` 时忽略。
- 默认 `false`，行为完全不变。
- 开启后覆盖 `defaultEdit` / `keepEdit` 的常驻效果：列级 `defaultEdit` 与 `keepEdit` 不再让单元格默认挂载表单项，改为点击激活。

### 2. 激活

- 点击/双击未激活的可编辑单元格 → `startEdit(rowKey, columnKey)` → `openEditor(cellKey)` → 该单元格挂载 `BodyEditCell`。
- **单元格激活后自动获取焦点**：`BodyEditCell` 挂载后（onMounted）主动把焦点移到编辑组件上，让用户可以直接输入，无需再次点击。
  - 优先调用组件实例的 `focus()` 方法（Input / InputNumber / Select / DatePicker 等 antd 组件均暴露该方法）。
  - 若组件没有 `focus()`，降级为在编辑容器内查找可聚焦元素（`input`、`textarea`、`[tabindex]`）并调用 `focus()`。
  - 仅 `singleActive` 开启时自动聚焦；关闭时保持现有行为，避免影响既有交互。
  - 使用 `nextTick` 等待 DOM 挂载完成后再聚焦。
- `singleActive` 开启时，不主动关闭任何其他单元格。
- `editable: false` 的单元格不可激活。

### 3. 失焦自校验退出（核心）

在 `BodyEditCell` 的编辑态容器上监听 `focusout`：

1. 判定焦点是否真正离开该单元格的编辑容器：
   - `relatedTarget` 位于编辑容器内 → 不视为离开；
   - `relatedTarget` 位于 antd 浮层内（`.ant-select-dropdown`、`.ant-picker-dropdown`、`.ant-cascader-menu`、`.ant-tooltip` 等，前缀使用 `@{ant-prefix}` 变量对应的配置值）→ 不视为离开；
   - 其余情况视为离开。
2. 确认离开后，该单元格自行调用 `validateEdit()`：
   - 校验通过 → 调用 `finishEdit(rowKey, columnKey)` 退出编辑态，回归普通渲染；
   - 校验失败 → 保持编辑态，继续显示错误提示（红三角 + tooltip）。
3. 值变化时仍走现有 `onEditChange` 实时校验路径，即时更新错误提示，但不触发退出。

### 4. 失败单元格的保持与修正

- 校验失败的单元格保持挂载 `BodyEditCell`，可继续编辑、再次失焦重试。
- 用户可随时点击其他单元格激活，失败单元格不阻挡新单元格。
- 因此允许多个单元格并存编辑态：所有校验失败的单元格 + 当前激活的单元格。
- 修正到校验通过后，下一次失焦自动退出。

### 5. 退出路径汇总

| 触发                         | 行为                                             |
| ---------------------------- | ------------------------------------------------ |
| 单元格激活                   | 挂载编辑组件并自动聚焦                           |
| 值变化                       | 实时自检并更新错误提示，不退出                   |
| 失焦且校验通过               | 退出编辑态                                       |
| 失焦且校验失败               | 保持编辑态                                       |
| 点击其他单元格               | 新单元格激活并自动聚焦；旧单元格仅在自身失焦时按上述规则处理 |
| `validateAll()` / 提交       | 校验所有已挂载编辑单元格，不改变其编辑态         |

### 6. 边界

- `singleActive: false`（默认）：行为不变，`defaultEdit` / `keepEdit` 照旧常驻。
- `mode: 'row'`：`singleActive` 被忽略。
- 单元格级 `editable(context) === false`：不可激活，也不渲染表单项。
- `props.dataSource` 变化触发 `clearEdit()`：清空所有编辑态，与现有行为一致。
- `addEditRow()` 新增行后通过 `nextTick` 重新 `startEdit`：在 `singleActive` 下该行进入编辑态，符合预期。

## 组件与数据流

- `TableEditableConfig`（`utils/editable.ts`）：新增 `singleActive` 配置字段。
- `useEditable`（`hooks/useEditable.ts`）：提供 `singleActive` computed（结合 `mode === 'cell'`），并暴露给表格上下文；`finishEdit` 复用现有实现作为单元格退出入口。
- `BodyCell.vue`：`isEditing` 计算中，当 `singleActive` 开启时忽略 `defaultEdit` / `keepEdit`，仅依赖 `editCellKeys`。
- `BodyEditCell.tsx`：编辑容器监听 `focusout`，实现焦点离开判定与自校验退出逻辑。
- 新增工具函数 `isFocusOutsideEditor(event, container)`（可置于 `utils/editable.ts` 或独立文件），封装 relatedTarget 的容器/浮层判定，便于单测。

## 错误处理

- `validateEdit()` 抛出或返回异常结果时，按失败处理：保持编辑态，不退出。
- 浮层判定需兼容 ConfigProvider 的 `prefixCls`：浮层类名前缀从表格/全局配置读取，而非硬编码 `ant-`。
- `focusout` 监听在组件卸载时移除，避免泄漏。

## 测试计划

- 单测：
  - `getTableEditable` 解析 `singleActive`；
  - `isFocusOutsideEditor` 对容器内、浮层内、外部三类 `relatedTarget` 的判定；
  - `singleActive` 开启时 `isEditing` 忽略 `defaultEdit` / `keepEdit` 的逻辑（视抽取情况而定）。
- 浏览器实测：
  - 20+ 行、`defaultEdit: true` 开启 `singleActive` 后不卡顿，默认全部为普通渲染；
  - 点击激活单元格变为表单项并自动聚焦，点击其他单元格新单元格激活并聚焦；
  - 失焦校验通过自动退出，失败保持；
  - 失败单元格与新激活单元格并存；
  - 修正失败单元格后失焦自动退出。
- 文档与两处 skill（`.agents`、`.codebuddy`）同步配置说明与示例。

## 验收标准

- 开启 `singleActive` 后，初始渲染不存在 `BodyEditCell`（表单项）挂载。
- 单元格激活后焦点自动落到编辑组件上，可直接输入。
- 任一时刻挂载的表单项数量 = 校验失败的单元格数 + 当前激活单元格数。
- 失焦校验通过即退出，失败即保持，且失败单元格不阻挡其他单元格激活。
- 关闭 `singleActive` 时，现有可编辑表格行为完全不变。
