---
title: ProTable - valueType 展示类型
outline: deep
---

# ProTable - valueType 展示类型

`ProTable` 列的 `valueType` 决定**只读单元格**的展示方式，支持字符串或 `(record, type) => valueType` 函数。除此之外，编辑态、搜索表单、列头筛选也会各自从 `valueType` 推导出默认控件，但三者是相互独立的链路，可分别显式覆盖。

| 链路 | 配置位置 | 推导入口 | 无匹配时 |
| --- | --- | --- | --- |
| 只读展示 | `valueType` | `formatWithValueType` | 原样展示 |
| 编辑态 | `editable.fieldType` / `editable.component` | `getEditableFieldTypeFromValueType` | `text` |
| 搜索表单 | `search.fieldType` | `getEditableFieldTypeFromValueType` | `text` |
| 列头筛选 | `filter.fieldType` | `VALUE_TYPE_TO_FIELD_TYPE` | `text` |

编辑态与搜索表单**共用** `getEditableFieldTypeFromValueType`，因此两者的推导结果必然一致；列头筛选走独立的 `VALUE_TYPE_TO_FIELD_TYPE`，覆盖范围更小。显式指定 `editable.fieldType` / `editable.component` / `search.fieldType` / `filter.fieldType` 时，对应链路的推导值会被覆盖。

注意：编辑态需要**列级**开启 `editable`（如 `editable: true` 简写）才会渲染可编辑单元格；仅设置表格级 `editable` 只启用编辑上下文，不会让列自动变为可编辑。

## 全量映射关系

下表覆盖全部 31 个 `valueType`，四条链路分别列出实际推导结果（均指**未显式覆盖**时的默认值）：

| valueType | 只读展示 | `editable.fieldType` | `search.fieldType` | `filter.fieldType` | 备注 |
| --- | --- | --- | --- | --- | --- |
| `text` | 原样展示 | `text` | `text` | `text` | 默认值 |
| `textarea` | 原样展示长文本 | `textarea` | `textarea` | `text` | 通常配 `hideInSearch: true`；列头筛选回退 `text` |
| `password` | 固定掩码 `••••••` | `password` | `password` | `text` | 通常配 `hideInSearch: true`；列头筛选回退 `text` |
| `digit` | 数字千分位，例如 `12,345` | `digit` | `digit` | `digit` | |
| `digitRange` | 数字区间，例如 `1,000 ~ 2,000` | `digitRange` | `digitRange` | `digitRange` | 编辑/搜索/筛选均为数字区间输入，值为 `[min, max]` |
| `percent` | 小数转百分比，例如 `0.256` 显示为 `25.6%` | `digit` | `digit` | `digit` | 编辑/搜索/筛选按 `digit` 处理 |
| `second` | 秒数转可读时长，例如 `3661` 显示为 `1小时1分1秒` | `digit` | `digit` | `digit` | 编辑/搜索/筛选按 `digit` 处理 |
| `money` | 人民币金额，例如 `12345.6` 显示为 `¥12,345.60` | `digit` | `digit` | `digit` | 编辑/搜索/筛选按 `digit` 处理 |
| `code` | 行内代码样式 | `text` | `text` | `text` | 无对应编辑器 |
| `jsonCode` | `JSON.stringify(value, null, 2)` 的块级代码样式 | `text` | `text` | `text` | 无对应编辑器 |
| `select` | 从 `valueEnum` 反查单项文本 | `select` | `select` | `select` | 需要 `valueEnum` |
| `radioGroup` | 从 `valueEnum` 反查单选文本 | `radioGroup` | `radioGroup` | `radioGroup` | 需要 `valueEnum` |
| `checkboxGroup` | 从 `valueEnum` 反查多选文本，以 `、` 连接 | `checkboxGroup` | `checkboxGroup` | `checkboxGroup` | 需要 `valueEnum` |
| `switch` | 显示 `是` / `否` | `switch` | `switch` | `switch` | |
| `treeSelect` | 递归从 `valueEnum` / `editable.fieldProps.treeData` 反查树节点文本，`children` 支持嵌套 | `treeSelect` | `treeSelect` | `treeSelect` | 数据源支持 `children` / `options` / `treeData` |
| `cascader` | 从数组 `valueEnum` 反查级联路径，例如 `广州 / 天河` | `cascader` | `cascader` | `cascader` | 数据源支持 `children` / `options` |
| `date` | dayjs 值按 `YYYY-MM-DD` 展示 | `date` | `date` | `date` | |
| `dateRange` | dayjs 区间按 `YYYY-MM-DD ~ YYYY-MM-DD` 展示 | `dateRange` | `dateRange` | `dateRange` | |
| `dateTime` | dayjs 值按 `YYYY-MM-DD HH:mm:ss` 展示 | `date` | `date` | `date` | 无独立编辑器，回退 `date` |
| `dateTimeRange` | dayjs 区间按 `YYYY-MM-DD HH:mm:ss ~ YYYY-MM-DD HH:mm:ss` 展示 | `dateRange` | `dateRange` | `dateRange` | 无独立编辑器，回退 `dateRange` |
| `fromNow` | 相对时间，例如 `3分钟前` / `2小时后` | `date` | `date` | `date` | 只读展示为相对时间，其余回退 `date` |
| `time` | dayjs 值按 `HH:mm:ss` 展示 | `time` | `time` | `time` | |
| `timeRange` | dayjs 区间按 `HH:mm:ss ~ HH:mm:ss` 展示 | `timeRange` | `timeRange` | `timeRange` | |
| `color` | 18×18 色块 + 色值，不撑高单元格行高 | `color` | `color` | `text` | 列头筛选无 color 控件，回退 `text` |
| `rate` | 紧凑只读星级，支持半星 | `rate` | `rate` | `text` | 列头筛选回退 `text` |
| `slider` | 只读进度条 + 数值 | `slider` | `slider` | `text` | 列头筛选回退 `text` |
| `index` | 当前行序号，跨页连续，不需要 `dataIndex` | `text` | `text` | `text` | 展示型，通常配 `hideInSearch: true` |
| `indexBorder` | 浅蓝 pill 样式当前行序号，跨页连续，不需要 `dataIndex` | `text` | `text` | `text` | 展示型，通常配 `hideInSearch: true` |
| `avatar` | Ant Design Vue `Avatar`，值作为图片地址 | `text` | `text` | `text` | 展示型，通常配 `hideInSearch: true` |
| `image` | Ant Design Vue `Image`，hover 只显示眼睛图标 | `text` | `text` | `text` | 展示型，通常配 `hideInSearch: true` |
| `progress` | Ant Design Vue `Progress`，值作为百分比 | `text` | `text` | `text` | 展示型，通常配 `hideInSearch: true` |

说明：

- 推导出的 `fieldType` 是默认值；对应的显式配置（`editable.fieldType` / `editable.component`、`search.fieldType`、`filter.fieldType`）存在时**优先使用**。
- `textarea` / `password` 在编辑态与搜索表单中都有对应表单组件，但长文本和密码列通常不适合作为搜索条件，建议配置 `hideInSearch: true`；列头筛选无对应控件，会回退为 `text`。
- `edit` / `search` / `filter` 无对应推导时均回退为 `text` 输入框；展示型列建议配合 `hideInSearch: true` 使用。

## 只读展示分类

按展示形态可归为 5 类：

| 分类 | valueType |
| --- | --- |
| 文本与数值 | `text`、`textarea`、`password`、`digit`、`digitRange`、`percent`、`second`、`money`、`code`、`jsonCode` |
| 选择类 | `select`、`radioGroup`、`checkboxGroup`、`switch` |
| 树与级联 | `treeSelect`、`cascader` |
| 日期时间 | `date`、`dateRange`、`dateTime`、`dateTimeRange`、`time`、`timeRange`、`fromNow` |
| 展示型 | `color`、`index`、`indexBorder`、`avatar`、`image`、`progress`、`rate`、`slider` |

## 选项来源与优先级

选择类、树与级联列的展示文本通过 `valueEnum` 反查；编辑态的选项来源优先级为 `request 结果 > editable.fieldProps.options > valueEnum`，显式传入 `options: []` 表示不展示选项、不会回退到 `valueEnum`。

- `valueEnum` 支持 `Record<string, ValueEnumType>`、`ValueEnumType[]`（树/级联）以及 `(record) => Record<string, ValueEnumType>` 函数形式。
- `valueEnum` 中的 `status` / `color` 元数据命中时会继续渲染 `Badge` / `Tag`。
- `bodyCell` 插槽与 `customRender.children` 优先于 `valueType`；`renderText` 的返回值会继续交给 `valueType` 格式化。
- `index` / `indexBorder` 不使用单元格值、`valueEnum` 或 `renderText`；`bodyCell` 插槽与 `customRender.children` 仍然优先。

## 日期与国际化

日期时间类 `valueType`（`date` / `dateRange` / `dateTime` / `dateTimeRange` / `time` / `timeRange`）使用内置展示格式，`dateFormatter` 同样适用；`fromNow` 始终展示相对时间，不受 `dateFormatter` 影响。列顶层 `fieldProps` 仅用于查询表单，不参与只读展示；`editable.fieldProps` 仅作用于编辑态。例如给日期列设置 `fieldProps: { format: 'YYYY/MM/DD' }`，只读单元格仍显示 `YYYY-MM-DD`。

`fromNow` 的相对时间、`money` 的货币符号与千分位、`digit` / `digitRange` 的数字格式，以及 `switch` 的“是/否”、`second` 的“秒/分/小时”均跟随 `ProConfigProvider` 的 `locale` / `intl`：相对时间由 `Intl.RelativeTimeFormat` 按语言生成，货币符号取 `intl` 的 `moneySymbol`，其余文案取 `valueType.*` 语言包。未配置时默认 `zh-CN`。

## 写法示例

```ts
// 最简写法：只写 valueType，编辑和搜索自动推导
{
  title: '状态',
  dataIndex: 'status',
  valueType: 'select',
  valueEnum: StatusValueEnum,
}

// 覆盖编辑/搜索/筛选控件
{
  title: '完成率',
  dataIndex: 'percent',
  valueType: 'percent',
  editable: { fieldType: 'digit' },
  search: { fieldType: 'digit' },
  filter: { fieldType: 'digit' },
}

// 长文本列不参与搜索
{
  title: '备注',
  dataIndex: 'remark',
  valueType: 'textarea',
  hideInSearch: true,
}

// 函数式 valueType
{
  title: '动态类型',
  dataIndex: 'value',
  valueType: (record) => (record.kind === 'percent' ? 'percent' : 'text'),
}
```

## 只读展示示例

覆盖全部 `valueType` 的只读渲染效果，包含文本与数值、选择类、树与级联、日期时间、展示型以及函数式 `valueType`。

:::demo

table-value-type/display

::::

## 编辑、搜索与筛选推导示例

同一列配置 `valueType` 后，可编辑单元格、搜索表单、列头筛选各自按全量映射表推导；可点击单元格进入编辑，点击表头筛选图标查看筛选控件，并对比显式覆盖与 `hideInSearch` 的效果。

:::demo

table-value-type/mapping

::::
