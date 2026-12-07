# 可编辑表格 fieldType 内置组件设计

日期：2026-12-07

## 背景

当前 ProTable 编辑态只通过 `editable.component` 指定编辑器，缺省为 `Input`；没有类似 ProForm Item 的 `fieldType` 内置字段类型配置。与此同时，表格列类型虽然继承了 `ProFormItemType`，列顶层已有 `fieldType`，但它是给查询表单使用的，编辑态不应直接复用，避免查询表单和单元格行为互相影响。

本次要把编辑态的内置组件选择改造成接近 Form Item 的配置方式：在 `editable` 下新增 `fieldType`，由表格自己维护 `fieldType -> antd 组件` 映射；`editable.component` 保留为自定义组件入口，且优先级最高。

选项类组件的 request / valueEnum / `${dataIndex}Text` 写入等能力沿用 `docs/superpowers/specs/2026-12-07-editable-option-components-design.md` 的设计，本设计只负责 API、组件解析、回调和值转换。

## 目标与非目标

**目标**

- 在 `editable` 下新增 `fieldType`，支持用字符串选择表格内置编辑器。
- 保持 `editable.component` 为最高优先级的自定义组件入口，并给自定义组件明确、统一的 props / events 契约。
- 把 `editable.props` 直接改名为 `editable.fieldProps`，删除 `editable.on`。
- 新增 `editable.onChange`，并让 `fieldProps.onChange` 优先；两者签名一致，可在值变化时修改同行其他字段。
- 明确 `valueGetter` / `valueSetter` 作为赋值前 / 提交前转换钩子的语义，并修复 `valueSetter` 未等待 Promise 的问题。
- 同步更新官方文档、示例以及两处 skill 文档 / 示例。

**非目标**

- 不直接复用 Form 的 `fieldComponentMap` 或 Field 组件；表格只复用 Form 的字段类型命名风格。
- 不支持 `formSet`、`formList`、`group`、`divider`、`upload*`、`editor` 这类不适合单元格的字段类型。
- 不读取列顶层 `fieldType` 作为编辑态依据。
- 不为 `editable.props` / `editable.on` 保留兼容别名。

## 决策摘要

| 主题 | 决策 |
| --- | --- |
| 内置组件来源 | 表格自有映射，映射到 antd 组件；`color` 使用表格内部轻量封装 |
| `fieldType` 范围 | Form 可编辑类型子集 + 表格专用 `autoComplete` |
| `component` 优先级 | 最高；存在时完全忽略 `fieldType` |
| `props` 命名 | 直接改名为 `fieldProps`，不兼容旧写法 |
| `on` 配置 | 删除；其他事件通过 `fieldProps.onXxx` 传入 |
| `fieldProps` 函数签名 | 保持表格 context：`{ value, record, recordIndexs, column, updateValue, updateRecord, setFieldValue }` |
| `fieldType` 来源 | 只读 `editable.fieldType`，不读列顶层 `fieldType` |
| 非法 `fieldType` | 回退 `text` / `Input`，使用 `noteOnce` 对同一非法值 warn 一次 |
| 自定义组件事件 | 统一 `value` / `onUpdate:value` / `change`，不再按组件名改成 `checked` |
| `onChange` | 新增顶层 `editable.onChange`；`fieldProps.onChange` 存在时只调用它 |
| `onChange` 时机 | 先写当前字段，再调用最终 `onChange`，再校验和提交 |
| 转换钩子 | 保留 `valueGetter` / `valueSetter` 名称，补充文档，并等待 `valueSetter` 返回值 |

## 架构

### 1. `utils/editable.ts`

新增集中解析逻辑：

- `EditableFieldType`：支持字段类型联合类型。
- `EDITABLE_FIELD_COMPONENT_MAP`：`fieldType -> 组件` 的表格自有映射。
- `normalizeEditableFieldType(raw)`：`kebab-case` 转 `camelCase`，校验合法性。
- `resolveEditableEditor(config, context)`：返回 `{ Component, fieldType, isCustom }`。
- `normalizeEditableFieldType(raw)` 内部使用项目 `noteOnce` 机制，对同一非法值只 warn 一次。

扩展 `EditableContext`：

```ts
export interface EditableContext<T = Record<string, any>> {
  value: any
  record: T
  recordIndexs: number[]
  column: { key?: EditableKey; dataIndex?: DataIndex }
  updateValue: (value: any) => void
  updateRecord: (patch: Partial<T>) => void
  setFieldValue: (dataIndex: DataIndex, value: any) => void
}
```

### 2. `BodyEditCell.tsx`

- 用 `resolveEditableEditor(config.value, cellParams.value)` 替换当前 `component` computed。
- 删除 `editOnListeners` 与 `tmpListeners` 中对 `editable.on` 的读取和合并。
- `editProps` 改读 `config.value?.fieldProps`。
- 内置组件沿用 `getEditorValueProps()`，保留 Switch / Checkbox 的 `checked` 适配。
- 自定义组件强制走 `{ value, 'onUpdate:value' }`，不做 `checked` 适配。
- `fieldProps.onXxx` 作为普通事件透传；`onChange` 保留给表格，不透传给组件。
- `onChange` 回调优先级：`fieldProps.onChange ?? config.onChange`。
- `updateEditRow()` 之后、校验之前调用最终 `onChange`。
- `valueSetter` 使用 `await`，但仍保留“配置后接管默认写回”的语义。

### 3. `BodyTextCell.ts`

当前显示格式通过 `editable.component` 和 `editable.props.format` 推断。改造后：

- 不再读取 `editable.props`。
- 复用字段类型解析结果，读取 `fieldProps.format`。
- `fieldProps` 为函数时不在展示阶段执行，显示格式按未配置处理，避免副作用。

## 详细设计

### 1. 列级 editable API

```ts
export interface EditableColumnConfig<T = Record<string, any>> {
  component?: any | ((context: EditableContext<T>) => any)
  fieldType?: EditableFieldType | `${EditableFieldType}`
  fieldProps?: Record<string, any> | ((context: EditableContext<T>) => Record<string, any>)
  onChange?: (value: any, ...args: [...any[], EditableContext<T>]) => void
  trigger?: EditableTrigger | EditableTrigger[]
  defaultEdit?: boolean | ((context: EditableContext<T>) => boolean)
  keepEdit?: boolean
  editable?: (context: EditableContext<T>) => boolean
  rules?: any[] | ((context: EditableContext<T>) => any[])
  onEdited?: (context: EditableContext<T>) => void
  valueGetter?: (context: EditableContext<T>) => any
  valueSetter?: (context: EditableContext<T>) => boolean | Promise<any>
  request?: (params: Record<string, any>) => Promise<Record<string, any>[]>
  dependencies?: (string | number | readonly (string | number)[])[]
}
```

变更点：

- 新增 `fieldType` / `fieldProps` / `onChange`。
- 删除 `props` / `on`。
- 其余字段保持不变。

### 2. 内置字段类型与映射

支持的 `fieldType`：

- 文本类：`text`、`digit`、`textarea`、`password`
- 选择类：`select`、`treeSelect`、`cascader`、`autoComplete`
- 勾选类：`checkbox`、`checkboxGroup`、`radioGroup`、`switch`
- 其他：`slider`、`rate`、`color`
- 日期时间：`date`、`dateRange`、`time`、`timeRange`

映射目标：

| fieldType | 组件 |
| --- | --- |
| `text` | `Input` |
| `digit` | `InputNumber` |
| `textarea` | `Input.TextArea` |
| `password` | `Input.Password` |
| `select` | `Select` |
| `treeSelect` | `TreeSelect` |
| `cascader` | `Cascader` |
| `autoComplete` | `AutoComplete` |
| `checkbox` | `Checkbox` |
| `checkboxGroup` | `CheckboxGroup` |
| `radioGroup` | `RadioGroup` |
| `switch` | `Switch` |
| `slider` | `Slider` |
| `rate` | `Rate` |
| `color` | 表格内部轻量颜色输入封装 |
| `date` | `DatePicker` |
| `dateRange` | `RangePicker` |
| `time` | `TimePicker` |
| `timeRange` | `TimeRangePicker` |

`autoComplete` 是表格专用类型，Form 的 `ProFieldType` 当前没有该枚举。`color` 不复用 Form 的 `FieldColor`，避免引入 Form 上下文依赖；表格只做原生 `input[type=color]` 的轻量封装，满足基本编辑与值回写。

`normalizeEditableFieldType()` 支持 `tree-select`、`date-range` 等 kebab 写法，统一转成 camelCase 后再查表。未配置或非法的 `fieldType` 均回退 `text`，非法值通过项目 `noteOnce` 机制打印一次 warn，不阻断渲染。

### 3. 组件解析与自定义组件契约

解析顺序：

```text
editable.component
  -> editable.fieldType 映射
  -> text / Input
```

`editable.component` 存在时：

- 函数形式仍用 `cellParams` 调用。
- 返回值直接作为组件渲染。
- `fieldType` 被完全忽略，不参与映射、props 过滤或选项能力判断。
- 仅沿用 `getComponentName(component)` 做通用适配（如宽度、focus-out 行为）。
- 值绑定强制统一为 `value` / `onUpdate:value`；不再因为组件名匹配 Switch / Checkbox 而改成 `checked`。

自定义组件契约文档需要明确：

**接收的 props**

- `value`：当前编辑值。
- `options`：由 `request > fieldProps.options > valueEnum` 解析出的选项。
- `loading`：`request` 加载状态。
- `status`：校验错误时为 `'error'`。
- `style`：单元格内编辑器的宽度样式。
- `fieldProps` 中除 `onChange` 外的透传属性与事件。

**需要 emit 的事件**

- `onUpdate:value`：同步编辑值。
- `onChange`：触发表格校验和提交。仅 `onUpdate:value` 不同步提交。
- 可选：暴露 `focus()` 供单元格自动聚焦。

**事件透传**

- `fieldProps.onBlur` / `fieldProps.onFocus` 等作为普通事件透传。
- `fieldProps.onChange` 作为表格回调处理，不作为组件事件透传。
- `editable.on` 删除。

### 4. `onChange` 与同行字段联动

`editable.onChange` 与 `fieldProps.onChange` 共享签名：

```ts
type EditableChangeHandler<T> = (
  value: any,
  ...args: [...any[], EditableContext<T>]
) => void
```

优先级：两者同时存在时，只调用 `fieldProps.onChange`，`editable.onChange` 作为兜底。

调用顺序：

1. 编辑组件 emit `onUpdate:value`，更新 `editValue`。
2. 未配置 `valueSetter` 时，`updateEditRow()` 将当前字段写入编辑行；配置 `valueSetter` 时由它负责写回，并等待其返回。
3. 调用最终 `onChange(value, ...rest)`，其中 `rest` 最后一项为 `context`。
4. 执行校验。
5. 校验通过后提交。

`context` 新增两个写字段方法：

- `updateRecord(patch)`：浅合并到当前编辑行，适合一次改多个顶层字段。
- `setFieldValue(dataIndex, value)`：按 `DataIndex` 写入，支持嵌套路径。

两者只修改编辑态行，不修改原始 `dataSource`，也不递归触发 `onChange`。需要写当前字段时仍走组件自身的 `onUpdate:value` / `onChange` 链路。

### 5. 值转换与格式化

**`valueGetter`：赋值前转换**

读取行值到 `editValue` 时调用：

```ts
editValue.value = config.value?.valueGetter?.(cellParams.value) ?? value
```

用于把后端值转换成编辑组件可接受的形态，例如：

- 日期字符串转 `dayjs`
- `'1,2'` 转数组
- 枚举值转 `{ value, label }`

返回 `null` / `undefined` 会回退原值，`0` / `false` / `''` 会保留。

**`valueSetter`：提交前转换**

配置后完全接管写回逻辑，当前实现的 `await` 缺失需要修复。修复后语义为：

```ts
await valueSetter(cellParams.value)
```

值变更后仍继续校验与提交；`valueSetter` 内部可用 `updateValue` / `setFieldValue` / `updateRecord` 写回转换后的值。

**格式化**

- 编辑态日期类由 `fieldProps.format` / `valueFormat` 控制，通过 `toEditorDateValue` / `fromEditorDateValue` 转换。
- 普通展示继续由 `formatDisplayValue` 处理：valueEnum 文本、布尔值 `是/否`、dayjs 格式化、数组 `、` 连接。
- `BodyTextCell` 的日期显示格式改从字段类型解析结果与 `fieldProps.format` 推断，不再读取 `editable.props.format`。

### 6. 与选项类组件设计的关系

前一份设计中的以下能力保持不变：

- 选项组件范围：Select / TreeSelect / Cascader / CheckboxGroup / RadioGroup / AutoComplete。
- 全部支持 `request`，无 `dependencies` 时激活加载一次。
- `parsingValueEnumToArray` 优先取 `ValueEnumType.value`。
- CheckboxGroup / RadioGroup 的 `loading` 转 `disabled`。
- 值变化时写 `${dataIndex}Text`。
- 无边框组件 1px margin 与 Rate `padding: 0 1px`。

`fieldType` 只是选择内置编辑器的新入口，不改变这些能力。

### 7. 文档与迁移范围

需要同步修改：

- `docs/component/table.md`
- `docs/examples/table/cell-editable.vue`
- `docs/examples/table/editable.vue`
- `docs/examples/table/editable-dependencies.vue`
- `docs/examples/table/editable-single-active.vue`
- `docs/examples/form/editable-components.vue`
- `docs/examples/form/editable-table-field.vue`
- `.codebuddy/skills/pro-design-components/docs/table.md`
- `.codebuddy/skills/pro-design-components/demo/table.md`
- `.agents/skills/pro-design-components/docs/table.md`
- `.agents/skills/pro-design-components/demo/table.md`

文档必须包含：

- `fieldType` / `fieldProps` / `onChange` 配置说明。
- `editable.component` 的 props / events 契约表。
- 自定义组件示例。
- `fieldProps.onChange` 修改同行其他字段的示例。
- `valueGetter` / `valueSetter` 的转换示例。

## 测试计划

- 纯函数单测：
  - `normalizeEditableFieldType`：正常值、kebab-case、非法值回退。
  - `resolveEditableEditor`：`component` 优先级、`fieldType` 映射、无配置回退 `Input`。
  - 非法 `fieldType` 通过 `noteOnce` 只 warn 一次。
- 组件 / 浏览器端到端：
  - 各内置 `fieldType` 能正确渲染并回写值。
  - 自定义组件使用 `value` / `onUpdate:value` / `change` 正常工作。
  - `fieldProps.onChange` 优先于 `editable.onChange`。
  - `onChange` 内 `setFieldValue` / `updateRecord` 能修改同行其他字段。
  - `valueGetter` 把后端字符串转成组件值；`valueSetter` 把组件值转回业务值。
  - 日期字段 `format` 在编辑态和展示态一致。
- 全量回归：`pnpm test:unit`、`pnpm lint`、`pnpm typecheck`、`pnpm docs:build`。

## 风险与边界

- `props -> fieldProps`、`on -> onChange` 是不兼容变更，所有示例、文档与 skill 必须同步，否则会留下失效配置。
- 自定义组件只保证 `value` / `onUpdate:value` / `change` 契约；若组件依赖 `checked` 或其他专有事件，需要自行适配。
- `fieldProps.onChange` 被调用时当前值已写入编辑行，用户回调里读取 `context.record` 应看到新值。
- `updateRecord` / `setFieldValue` 只修改编辑态行，不能替代 `onSave` 持久化。
- `BodyTextCell` 不执行函数形式的 `fieldProps`，因此函数里动态返回的 `format` 不会影响普通展示态。
- `color` 使用轻量封装，不承诺 Form `FieldColor` 的 readonly、清除和校验样式能力。
