---
title: ProForm - 可编辑表格表单项
outline: deep
---

# ProForm - 可编辑表格表单项

`fieldType: 'editableTable'`（`ProFieldType.EDITABLE_TABLE`）可以把可编辑表格直接作为表单项，实现“主表单 + 明细表格”的填写场景。表单项的值就是行数据数组，单元格编辑、增删行都会实时同步给表单，提交、重置、只读、禁用均由 `ProForm` 统一管理，无需再调用 `saveEdit()`，也不需要自己封装组件。

- 列配置与 `ProTable` 一致，通过 `fieldProps.columns` 传入。`editable.fieldType` 可选 `text`、`digit`、`select`、`date` 等内置编辑器，也可以用 `editable.component` 自定义编辑器。
- 单元格校验配置在列的 `editable.rules` 上。可编辑列默认常驻编辑态（内部通过 `keepEdit: true` 实现），无需额外配置；校验失败的单元格会红框并显示红色三角。
- 表单项自带汇总校验：提交时只要存在未通过的单元格，就在表单项下提示「表格中有 N 项未通过校验」并阻止提交，错误只标记在对应的单元格上，不会让整张表格变红。修正单元格后提示会实时更新或消失；表单项自身的 `rules`（如 `required`）可以正常使用。
- 数据行缺少 `rowKey` 时，组件会自动生成临时行标识用于内部定位，不会写入表单值。
- 只读时表格仅展示数据，不显示新增和操作列；禁用时不能编辑、新增和删除行。

::::demo

form/editable-table

::::

:::: details 可编辑表格的 fieldProps

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| columns | 表格列配置，同 `ProTable` 的 `columns`，带 `editable` 的列为可编辑列 | `ProTableColumnType[]` | `[]` |
| rowKey | 行标识，可以是字段名或取值函数 | `string \| ((record) => ProTableKey)` | `'id'` |
| editable | 表格级编辑配置，同 `ProTable` 的 `editable` | `boolean \| TableEditableConfig` | - |
| creatorRecord | 新增行的默认数据，可以是函数 | `object \| (() => object)` | - |
| creatorButtonProps | 新增按钮的配置，支持 `creatorButtonText`（按钮文案）和 `position`（`top` / `bottom`），传 `false` 不渲染新增按钮 | `ButtonProps & { creatorButtonText?: string; position?: 'top' \| 'bottom' } \| false` | - |
| deleteButtonProps | 删除按钮的配置，支持 `text`（按钮文案），传 `false` 不渲染操作列 | `ButtonProps & { text?: string } \| false` | - |
| max | 最多可添加的行数，达到上限后隐藏新增按钮 | `number` | - |
| min | 最少保留的行数，达到下限后删除按钮置为禁用 | `number` | - |

::::

可编辑表格推荐优先使用 `valueType` 自动推断编辑器；编辑态与只读展示不同或需显式指定编辑器时，可通过 `editable.fieldType` 使用全部 20 种内置编辑器：`text`/`password`/`textarea`、`digit`、`digitRange`、`select`、`treeSelect`、`cascader`、`autoComplete`、`checkbox`/`checkboxGroup`、`radioGroup`、`switch`、`slider`、`rate`、`color`、`date`/`dateRange`、`time`/`timeRange`；只有自定义 Vue 组件或按行动态选择编辑器时才用 `editable.component`。日期时间类字段在数据层统一使用字符串（如 `2026-01-01`、`10:00:00`），编辑时内部转换为 dayjs 对象，提交后转回字符串；默认格式 DatePicker/RangePicker 为 `YYYY-MM-DD`、TimePicker/TimeRangePicker 为 `HH:mm:ss`，可通过 `editable.fieldProps.format` 覆盖。Switch/Checkbox 由组件自动适配 `checked` 绑定。Input/TextArea/InputPassword/InputNumber/Select/TreeSelect/Cascader/AutoComplete/DatePicker/RangePicker/TimePicker/TimeRangePicker/EditableColor 默认开启 `allowClear`，可通过 `editable.fieldProps.allowClear: false` 覆盖。输入类默认 placeholder 为「请输入」，选择类为「请选择」，区间类为 `['请选择', '请选择']`（与 Form 一致，走国际化），可通过 `editable.fieldProps.placeholder` 覆盖。

::::demo

form/editable-components

::::

## 相关 API

更多单元格编辑配置见 [ProTable - 可编辑表格](/component/table-editable)。

### ProFormItemType 相关

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| fieldType | 设为 `'editableTable'`（`ProFieldType.EDITABLE_TABLE`）启用可编辑表格表单项 | `ProFieldType` | `ProFieldType.TEXT` |
| fieldProps | 可编辑表格的列、行、编辑与按钮配置，见上表 | `Record<string, any>` | - |
| onInit | 初始化回调，参数为 `{ tableRef, addRow, removeRow, validateAll, clearValidate }` | `(api) => void` | - |
