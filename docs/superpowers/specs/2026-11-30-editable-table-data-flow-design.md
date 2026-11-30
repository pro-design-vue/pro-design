# 可编辑表格数据流重构设计

## 背景

当前可编辑表格在内部直接使用 `toRaw(props.dataSource)` 作为 `rawData`。这意味着内部保存、新增行、拖拽等行为可能修改父级传入数组的底层对象，破坏 Vue 单向数据流，也让“编辑中的数据”和“已提交的数据”边界不清晰。

同时，当前 `saveEdit()` 只返回 `boolean`，调用方无法直接拿到保存后的完整数据源；Form 场景下也没有稳定的校验入口。

## 目标

1. 可编辑表格内部维护独立数据源 `rawData`，不修改 `props.dataSource`。
2. 区分 cell 模式与 row 模式的提交边界。
3. `saveEdit()` 返回 `[err, data]`，`data` 是内部完整 `dataSource`。
4. 补充 row 编辑专用 API、校验范围 API 和清空校验 API。
5. `dataSource` 支持 `v-model:dataSource`，内部数据变化同时触发 `data-change` 和 `update:dataSource`。
6. Form 提交时可通过 `Form.Item rules.validator` 触发表格校验。
7. 移除 `applyOnSave`，`onSave` 仅作为可中止保存的回调。

## 非目标

- 不实现 ProTable 作为 Form 受控字段的 `value` / `onChange` 契约。
- 不新增 Form 二次包装组件；后续如需受控表单项，可基于本设计暴露的 `validateAll()` / `saveEdit()` 再次封装。
- 不改变现有校验规则 `rules` 的语义。
- 不改变已有 `editErrorDisplay` 的 inline/focused 展示逻辑。
- 不保留旧 `applyOnSave` 兼容行为。

## 核心原则

1. `props.dataSource` 是外部输入，只负责初始化和父级更新覆盖。
2. `rawData` 是表格内部真实数据源。
3. `editRowsMap` 是编辑草稿，不是最终数据。
4. cell 模式提交即写回；row 模式保存后才写回。
5. 内部数据变化统一通过 `data-change` 和 `update:dataSource` 通知外部。
6. props 同步到内部时，不反向触发事件，避免双向绑定回环。

## 数据流

### props.dataSource 同步

- 初始化时，将 `props.dataSource` 深拷贝为内部 `rawData`，确保内部不持有父级数据引用。
- `props.dataSource` 更新时，重新深拷贝并覆盖内部 `rawData`。
- 每次覆盖时清空所有编辑草稿、编辑态和校验错误状态。
- props 同步引起的 `rawData` 变化不触发 `data-change` / `update:dataSource`。

### cell 模式

- 单元格进入编辑时创建草稿值。
- 单元格提交时立即将草稿写回内部 `rawData`。
- 写回后清除该单元格编辑态。
- 不走 `onSave`。
- 内部数据变化后触发：
  - `data-change(dataSource)`
  - `update:dataSource(dataSource)`

### row 模式

- `startEditRow(rowKey)` 或 `startEdit(rowKey)` 时，基于当前内部行创建 `cloneDeep` 草稿。
- 编辑过程中只修改 `editRowsMap`。
- 取消编辑丢弃草稿。
- `saveEdit()` / `saveEditRow()` 流程：
  1. 按 scope 校验草稿。
  2. 校验失败则返回错误，不写回。
  3. 校验通过后调用 `editable.onSave(changes)`。
  4. `onSave` 返回 `false` 或 `{ success: false }` 时中止保存。
  5. 将草稿写回内部 `rawData`。
  6. 清除编辑态。
  7. 触发 `data-change` 和 `update:dataSource`。
  8. 返回成功结果。

### 新增与删除行

- `addEditRow(record, position)`
  - cell 模式：直接写入内部 `rawData`，并触发数据变化事件。
  - row 模式：创建草稿行，保存后才写入内部 `rawData`。
- `removeEditRow(rowKey)`
  - 按 rowKey 从内部 `rawData` 立即删除。
  - 清除对应草稿和编辑态。
  - 触发 `data-change` 和 `update:dataSource`。
  - 行不存在时返回 `false`。

## 事件

内部 `rawData` 因可编辑操作发生变化时，统一由内部 helper 触发：

```ts
emit('data-change', rawData.value)
emit('update:dataSource', rawData.value)
```

两个事件的 payload 都是内部完整 `dataSource` 新数组。

props 同步导致的内部更新不触发这两个事件，避免 `v-model:dataSource` 回环。

`update:dataSource` 在这里表示表格数据源双向绑定，不是 Form.Item 的 `value` / `onChange` 契约。

## API

### 保存 API

```ts
saveEdit(rowKey?: Key): Promise<[EditableSaveError | undefined, DefaultRecordType[]]>
saveEditRow(rowKey: Key): Promise<[EditableSaveError | undefined, DefaultRecordType]>
```

- `saveEdit(rowKey?)`
  - `rowKey` 可选。
  - row 模式省略 rowKey 时保存所有正在编辑的行。
  - 返回 `[err, fullData]`。
  - 无编辑内容或表格未启用可编辑时返回 `[undefined, rawData]`。
- `saveEditRow(rowKey)`
  - rowKey 必填。
  - 内部复用 `saveEdit(rowKey)`。
  - 返回 `[err, rowData]`。
  - 成功时 `rowData` 是写回内部 `rawData` 后的行数据。
  - 失败时 `rowData` 是当前内部行数据，不返回草稿数据。

### 行编辑 API

```ts
startEditRow(rowKey: Key): boolean
stopEditRow(rowKey: Key): boolean
addEditRow(record: DefaultRecordType, position?: 'top' | 'bottom'): boolean
removeEditRow(rowKey: Key): boolean
```

- `startEditRow` / `stopEditRow` / `saveEditRow` 只在 row 模式下生效。
- 其他模式下返回 `false` 或对应的空结果。
- 命名统一为 `editRow` 系列，沿用现有 `addEditRow`。

### 错误类型

```ts
type EditableSaveError =
  | {
      type: 'validate'
      errors: ErrorListObjectType[]
      errorMap: TableErrorListMap
      firstErrorKey?: string
    }
  | { type: 'save'; reason: unknown }
  | { type: 'row'; reason: 'not-found' }
```

- `validate`：草稿校验未通过。
- `save`：`onSave` 明确中止保存。
- `row`：rowKey 无效或目标行不存在。

### 校验 API

```ts
type EditableValidateScope = {
  rowKey?: Key
  columnKey?: Key
}

validateEdit(scope?: EditableValidateScope): Promise<TablePromiseErrorData>
validateAll(): Promise<TablePromiseErrorData>
clearValidate(scope?: EditableValidateScope): void
```

- `validateEdit()` 无参数时校验全部。
- `{ rowKey }` 校验单行。
- `{ rowKey, columnKey }` 校验单个单元格。
- 只传 `columnKey` 不合法，返回空结果。
- `validateAll()` 等价于 `validateEdit()`。
- `clearValidate()` 只清 UI 错误状态和 `activeErrorCellKey`，不修改草稿和 `rawData`。
- 校验失败时仍保持当前 inline/focused 错误展示和聚焦首个错误的逻辑。

## 配置调整

### TableEditableConfig

移除：

```ts
applyOnSave?: boolean
```

保留：

```ts
onSave?: (
  changes: EditableChange<T>[],
) => void | boolean | EditableSaveResult | Promise<void | boolean | EditableSaveResult>
```

新语义：

- `onSave` 只在 row 模式保存路径调用。
- cell 模式不调用 `onSave`。
- `onSave` 返回 `false` 或 `{ success: false }` 时中止保存。
- `onSave` 的返回值不再决定是否写回内部数据；写回是保存成功的固定结果。

`editable.onChange(editKeys)` 保持原语义，表示编辑行/单元格 key 变化，不承载数据源变化。

## Form.Item 集成

不新增 `value` / `onChange`。

提供 helper：

```ts
createProTableValidator(tableRef): (rule, value) => Promise<void>
```

行为：

- 内部调用 `tableRef.value?.validateAll()`。
- 校验失败时抛出第一个错误，Form.Item 展示错误并阻止 `onFinish`。
- 校验成功时不写数据、不调用 `onSave`。
- 表单 `onFinish` 中由用户自行调用 `saveEdit()` / `saveEditRow()` 获取 `[err, data]`。

示例：

```ts
const rules = [
  { validator: createProTableValidator(tableRef) },
]

const onFinish = async () => {
  const result = await tableRef.value?.saveEdit()
  if (!result) return
  const [err, data] = result
  if (err) return
  // 使用 data 提交表单
}
```

如后续需要真正的 Form 受控字段，可在 Form 层做二次包装，把 Form.Item 注入的 `value` / `onChange` 映射到本设计暴露的校验与保存 API。

## 实现影响范围

预计涉及：

- `packages/components/table/src/hooks/useEditable.ts`
  - 保存、草稿、校验、清空校验、错误类型、row API。
- `packages/components/table/src/components/InteralTable.vue`
  - props 深拷贝同步、事件抑制、统一 emit helper。
- `packages/components/table/src/components/Table.tsx`
  - expose 新 API。
- `packages/components/table/src/components/interface.ts`
  - TableAction 类型更新。
- table 包入口
  - 导出 `createProTableValidator` 和新增类型。
- `packages/components/table/src/utils/editable.ts`
  - 移除 `applyOnSave`，更新 `onSave` 文档语义，新增错误和 scope 类型。
- `packages/components/table/src/components/Body/BodyEditCell.tsx`
  - 支持按 scope 清空本地校验错误。
- `packages/components/table/src/components/context/TableContext.ts`
  - 如采用 context token 通知清空校验，需要扩展注入上下文。
- `docs/component/table.md`
  - 更新 API、事件、Form 校验示例。
- `__tests__`
  - 新增或调整可编辑表格测试。

## 测试计划

1. `props.dataSource` 更新后内部 `rawData` 是新数组，保存操作不修改父级数据。
2. props 同步不触发 `data-change` / `update:dataSource`。
3. cell 提交立即写回内部数据并触发两个事件。
4. row 编辑中只修改草稿，保存后才写回内部数据。
5. `onSave` 中止时返回 `save` 错误且不写回。
6. `saveEdit()` 返回 `[err, fullData]`。
7. `saveEditRow()` 返回 `[err, rowData]`。
8. `addEditRow` / `removeEditRow` 行为符合模式约束。
9. `validateEdit(scope)` 支持全部、单行、单单元格。
10. `validateAll()` 等价全量校验。
11. `clearValidate(scope)` 支持全部、单行、单单元格，且不修改数据。
12. `createProTableValidator` 校验失败时阻止 Form 提交。
13. 现有 inline/focused 错误展示与配置优先级测试保持通过。

## 验收标准

- 外部 `props.dataSource` 不会被可编辑流程原地修改。
- `v-model:dataSource` 可正常工作且不产生事件回环。
- cell 编辑提交后立即生效；row 编辑保存后才生效。
- `saveEdit()` / `saveEditRow()` 返回值满足 `[err, data]` 契约。
- Form.Item 提交时可以触发表格校验，失败时阻止提交。
- 文档和类型声明与实现一致。
