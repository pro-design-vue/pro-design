# 可编辑表格校验提示与必填标识设计

## 背景

ProTable 可编辑模式下，单元格校验错误当前通过每个错误单元格各自渲染一个 `Popover` 展示。多个单元格同时出错时，浮层会互相遮挡；弹层固定挂载到 `document.body`，没有统一避让策略。

同时，列配置已有 `rules`，其中 `EditRule.required` 已存在，但表格侧没有把必填信息反映到表头。

## 目标

1. 支持在表头标题前显示红色必填星号。
2. 支持两种校验错误展示方式：
   - `inline`：错误信息在单元格内右侧、垂直居中展示，不撑高行高。
   - `focused`：同一时刻只显示一个错误浮层，锚定当前聚焦的错误单元格。
3. 展示方式支持三级配置：全局 ConfigProvider、表格、列。
4. 默认使用 `inline`。
5. 不改变现有校验触发时机、`rules` 语义和 `onValidate` 回调。

## 非目标

- 不重构整个可编辑表格实现。
- 不改变 `editKeys`、`trigger`、`applyOnSave` 等既有编辑行为。
- 不实现类似 Form 的完整 `requiredMark` 策略。
- 不在函数形式 `rules` 上做表头必填推断。

## API

### 新增类型

```ts
export type EditErrorDisplay = 'inline' | 'focused'
```

### ConfigProvider

```ts
interface TableConfig {
  editErrorDisplay?: EditErrorDisplay
}
```

### 表格级 editable

```ts
interface TableEditableConfig {
  editErrorDisplay?: EditErrorDisplay
  // ...existing fields
}
```

### 列级 editable

```ts
interface EditableColumnConfig<T> {
  required?: boolean
  editErrorDisplay?: EditErrorDisplay
  rules?: EditRule[] | ((context: EditableContext<T>) => EditRule[])
  // ...existing fields
}
```

### 配置优先级

```ts
column.editable.editErrorDisplay
  ?? table.editable.editErrorDisplay
  ?? configProvider.table.editErrorDisplay
  ?? 'inline'
```

### 必填星号判定

1. `column.editable.required === true`：显示星号。
2. `column.editable.required === false`：强制不显示星号。
3. 未配置 `required`，且静态 `rules` 数组中存在 `required: true`：显示星号。
4. 函数形式 `rules` 不在表头执行，不能用于推断星号。

## 行为

### inline（默认）

- 错误信息绝对定位在单元格最右侧、垂直居中。
- 错误文本设置 `user-select: none`。
- 错误文本不参与布局，不撑高单元格和行。
- 输入框自动预留右侧空间，避免文字覆盖输入内容。
- 错误文本超长时省略，hover 通过原生 `title` 显示完整错误。
- 单元格继续保留红色错误边框。

### focused

- 同一时刻只显示一个校验错误浮层。
- 浮层锚定当前 `focus` 的错误单元格。
- 其他错误单元格只显示红色边框和右侧错误图标。
- 焦点切换到另一个错误单元格时，关闭旧浮层并显示新浮层。
- 点击保存触发整体校验时，自动聚焦第一个错误单元格并显示它的浮层。
- 没有错误时，不显示任何浮层。

### 通用行为

- 校验触发时机保持现状：值变化时触发、保存前触发。
- `onValidate` 回调保持现状。
- 错误列表仍保存在每个编辑器实例内部。
- 展示模式切换时，不保留过期浮层。

## 实现结构

### `packages/components/table/src/utils/editable.ts`

新增：

- `EditErrorDisplay` 类型。
- `getEditErrorDisplay(column, tableConfig, globalConfig)`。
- `isColumnRequired(column)`。

把 `required` 和 `editErrorDisplay` 加入 `EditableColumnConfig`。

把 `editErrorDisplay` 加入 `TableEditableConfig`。

### `packages/components/table/src/components/context/TableContext.ts` 或 ConfigProvider typing

补充全局 `table.editErrorDisplay` 类型和注入读取。

### `packages/components/table/src/components/Header/HeaderCellTitle.vue`

- 在标题前渲染必填星号。
- 使用 `isColumnRequired(column.originColumn)` 判定。
- 新增样式类 `-required-mark`。

### `packages/components/table/src/hooks/useEditable.ts`

- `EditableContextProps` 增加 `activeErrorCellKey` 和 `setActiveErrorCell`。
- `validateCells` 失败时，把第一个错误单元格设为 active。
- 单元格进入编辑、获得焦点时更新 active。

### `packages/components/table/src/components/Body/BodyEditCell.tsx`

- 根据 `getEditErrorDisplay` 选择渲染策略。
- `inline`：
  - 渲染右侧错误文本。
  - 不渲染 Popover。
- `focused`：
  - 仅 active 单元格渲染 Popover。
  - 非 active 错误单元格渲染右侧错误图标。
- 保留输入框 `status="error"`。

### `packages/theme-chalk/src/table/table.less`

新增样式：

- `-required-mark`
- `-cell-error-inline`
- `-cell-error-icon`

样式要求：

- 星号使用 `--pro-error`。
- 内联错误文本绝对定位、垂直居中、右对齐、`user-select: none`。
- 错误图标绝对定位在单元格右侧、垂直居中。

## 数据流

1. ConfigProvider 提供全局 `editErrorDisplay`。
2. `useContainer` / `useEditable` 读取表格级 `editable.editErrorDisplay`。
3. 每个 `BodyEditCell` 读取列级配置并调用 `getEditErrorDisplay` 得到最终模式。
4. 校验失败后写入编辑器局部 `errorList`。
5. `inline` 模式直接读取 `errorList[0].message` 渲染文本。
6. `focused` 模式通过 `activeErrorCellKey` 决定哪个单元格渲染浮层。
7. 保存前 `validateCells` 收集错误并通过 `onValidate` 回调暴露。

## 错误处理

- 函数形式 `rules` 无法在表头求值，必填星号只依赖显式 `required` 或静态规则。
- `required: false` 优先于 `rules.required: true`，用于兼容“规则必填但视觉不显示星号”的场景。
- `focused` 模式下，active 单元格不存在时不渲染任何浮层。
- 编辑退出、表格卸载时清理 active 状态。

## 测试

### 单元测试

覆盖：

- `getEditErrorDisplay` 三级优先级和默认值。
- `isColumnRequired` 的显式 `required` 优先级。
- 静态 `rules.required` 推断。
- `required: false` 覆盖规则推断。

### 浏览器测试

覆盖：

- 表头星号显示与隐藏。
- `inline` 模式错误文本在右侧居中、不可选中、不撑高行高。
- 长错误省略且 hover 可看全文。
- `focused` 模式同时只有一个浮层。
- 保存时聚焦第一个错误单元格。
- 全局、表格、列三级配置覆盖生效。

## 风险

- 给输入框预留右侧空间后，窄列可用输入宽度会减少。
- `focused` 模式依赖焦点状态，编辑单元格切换过快时可能出现浮层短暂闪动。
- 静态 rules 推断必填无法覆盖动态 rules，这是明确限制。
