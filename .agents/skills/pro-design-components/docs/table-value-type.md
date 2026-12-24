# ProTable - valueType 展示类型

`ProTable` 列的 `valueType` 决定**只读单元格**的展示方式，支持字符串或 `(record, type) => valueType` 函数。此外，编辑态、搜索表单、列头筛选也会各自从 `valueType` 推导出默认控件，但四者是独立链路，可分别显式覆盖。

| 链路     | 配置位置                                    | 推导入口                            | 无匹配时 |
| -------- | ------------------------------------------- | ----------------------------------- | -------- |
| 只读展示 | `valueType`                                 | `formatWithValueType`               | 原样展示 |
| 编辑态   | `editable.fieldType` / `editable.component` | `getEditableFieldTypeFromValueType` | `text`   |
| 搜索表单 | `search.fieldType`                          | `getEditableFieldTypeFromValueType` | `text`   |
| 列头筛选 | `filter.fieldType`                          | `VALUE_TYPE_TO_FIELD_TYPE`          | `text`   |

编辑态与搜索表单**共用** `getEditableFieldTypeFromValueType`，推导结果必然一致；列头筛选走独立的 `VALUE_TYPE_TO_FIELD_TYPE`，覆盖范围更小。显式指定 `editable.fieldType` / `editable.component` / `search.fieldType` / `filter.fieldType` 时，对应链路的推导值会被覆盖。

注意：编辑态需要**列级**开启 `editable`（如 `editable: true` 简写）才会渲染可编辑单元格；仅设置表格级 `editable` 只启用编辑上下文，不会让列自动变为可编辑。

## 全量映射关系

下表覆盖全部 31 个 `valueType`，四条链路分别列出**未显式覆盖**时的实际推导结果：

| valueType       | 只读展示                                    | `editable.fieldType` | `search.fieldType` | `filter.fieldType` | 备注                                              |
| --------------- | ------------------------------------------- | -------------------- | ------------------ | ------------------ | ------------------------------------------------- |
| `text`          | 原样展示                                    | `text`               | `text`             | `text`             | 默认值                                            |
| `textarea`      | 原样展示长文本                              | `textarea`           | `textarea`         | `text`             | 通常配 `hideInSearch: true`；列头筛选回退 `text`  |
| `password`      | 固定掩码 `••••••`                           | `password`           | `password`         | `text`             | 通常配 `hideInSearch: true`；列头筛选回退 `text`  |
| `digit`         | 数字千分位                                  | `digit`              | `digit`            | `digit`            |                                                   |
| `digitRange`    | 数字区间                                    | `digitRange`         | `digitRange`       | `digitRange`       | 编辑/搜索/筛选均为数字区间输入，值为 `[min, max]` |
| `percent`       | 小数转百分比                                | `digit`              | `digit`            | `digit`            | 编辑/搜索/筛选按 `digit` 处理                     |
| `second`        | 秒数转可读时长                              | `digit`              | `digit`            | `digit`            | 编辑/搜索/筛选按 `digit` 处理                     |
| `money`         | ¥ 千分位金额                                | `digit`              | `digit`            | `digit`            | 编辑/搜索/筛选按 `digit` 处理                     |
| `code`          | 行内代码样式                                | `text`               | `text`             | `text`             | 无对应编辑器                                      |
| `jsonCode`      | `JSON.stringify` 块级代码                   | `text`               | `text`             | `text`             | 无对应编辑器                                      |
| `select`        | 从 `valueEnum` 反查单项文本                 | `select`             | `select`           | `select`           | 需要 `valueEnum`                                  |
| `radioGroup`    | 从 `valueEnum` 反查单选文本                 | `radioGroup`         | `radioGroup`       | `radioGroup`       | 需要 `valueEnum`                                  |
| `checkboxGroup` | 从 `valueEnum` 反查多选文本，以 `、` 连接   | `checkboxGroup`      | `checkboxGroup`    | `checkboxGroup`    | 需要 `valueEnum`                                  |
| `switch`        | 显示 `是` / `否`                            | `switch`             | `switch`           | `switch`           |                                                   |
| `treeSelect`    | 递归反查树节点文本                          | `treeSelect`         | `treeSelect`       | `treeSelect`       | 数据源支持 `children` / `options` / `treeData`    |
| `cascader`      | 反查级联路径                                | `cascader`           | `cascader`         | `cascader`         | 数据源支持 `children` / `options`                 |
| `date`          | `YYYY-MM-DD`                                | `date`               | `date`             | `date`             |                                                   |
| `dateRange`     | `YYYY-MM-DD ~ YYYY-MM-DD`                   | `dateRange`          | `dateRange`        | `dateRange`        |                                                   |
| `dateTime`      | `YYYY-MM-DD HH:mm:ss`                       | `date`               | `date`             | `date`             | 无独立编辑器，回退 `date`                         |
| `dateTimeRange` | `YYYY-MM-DD HH:mm:ss ~ YYYY-MM-DD HH:mm:ss` | `dateRange`          | `dateRange`        | `dateRange`        | 无独立编辑器，回退 `dateRange`                    |
| `fromNow`       | 相对时间                                    | `date`               | `date`             | `date`             | 只读展示为相对时间，其余回退 `date`               |
| `time`          | `HH:mm:ss`                                  | `time`               | `time`             | `time`             |                                                   |
| `timeRange`     | `HH:mm:ss ~ HH:mm:ss`                       | `timeRange`          | `timeRange`        | `timeRange`        |                                                   |
| `color`         | 18×18 色块 + 色值                           | `color`              | `color`            | `text`             | 列头筛选无 color 控件，回退 `text`                |
| `rate`          | 紧凑只读星级，支持半星                      | `rate`               | `rate`             | `text`             | 列头筛选回退 `text`                               |
| `slider`        | 只读进度条 + 数值                           | `slider`             | `slider`           | `text`             | 列头筛选回退 `text`                               |
| `index`         | 当前行序号，跨页连续                        | `text`               | `text`             | `text`             | 展示型，通常配 `hideInSearch: true`               |
| `indexBorder`   | 浅蓝 pill 行序号，跨页连续                  | `text`               | `text`             | `text`             | 展示型，通常配 `hideInSearch: true`               |
| `avatar`        | Ant Design Vue `Avatar`                     | `text`               | `text`             | `text`             | 展示型，通常配 `hideInSearch: true`               |
| `image`         | Ant Design Vue `Image`                      | `text`               | `text`             | `text`             | 展示型，通常配 `hideInSearch: true`               |
| `progress`      | Ant Design Vue `Progress`                   | `text`               | `text`             | `text`             | 展示型，通常配 `hideInSearch: true`               |

说明：

- 推导出的 `fieldType` 是默认值；对应的显式配置（`editable.fieldType` / `editable.component`、`search.fieldType`、`filter.fieldType`）存在时**优先使用**。
- `textarea` / `password` 在编辑态与搜索表单中都有对应表单组件，但长文本和密码列通常不适合作为搜索条件，建议配置 `hideInSearch: true`；列头筛选无对应控件，会回退为 `text`。
- 编辑/搜索/筛选无对应推导时均回退为 `text` 输入框；展示型列建议配合 `hideInSearch: true` 使用。

## 只读展示分类

| 分类       | valueType                                                                                               |
| ---------- | ------------------------------------------------------------------------------------------------------- |
| 文本与数值 | `text`、`textarea`、`password`、`digit`、`digitRange`、`percent`、`second`、`money`、`code`、`jsonCode` |
| 选择类     | `select`、`radioGroup`、`checkboxGroup`、`switch`                                                       |
| 树与级联   | `treeSelect`、`cascader`                                                                                |
| 日期时间   | `date`、`dateRange`、`dateTime`、`dateTimeRange`、`time`、`timeRange`、`fromNow`                        |
| 展示型     | `color`、`index`、`indexBorder`、`avatar`、`image`、`progress`、`rate`、`slider`                        |

## 选项来源与优先级

选择类、树与级联列的展示文本通过 `valueEnum` 反查；编辑态选项来源优先级为 `request 结果 > editable.fieldProps.options > valueEnum`，显式传入 `options: []` 表示不展示选项、不会回退到 `valueEnum`。

- `valueEnum` 支持 `Record<string, ValueEnumType>`、`ValueEnumType[]`（树/级联）以及 `(record) => Record<string, ValueEnumType>` 函数形式。
- `valueEnum` 中的 `status` / `color` 元数据命中时会继续渲染 `Badge` / `Tag`。
- `bodyCell` 插槽与 `customRender.children` 优先于 `valueType`；`renderText` 的返回值会继续交给 `valueType` 格式化。
- `index` / `indexBorder` 不使用单元格值、`valueEnum` 或 `renderText`；`bodyCell` 插槽与 `customRender.children` 仍然优先。

## 日期与国际化

日期时间类 `valueType`（`date` / `dateRange` / `dateTime` / `dateTimeRange` / `time` / `timeRange`）使用内置展示格式，`dateFormatter` 同样适用；`fromNow` 始终展示相对时间，不受 `dateFormatter` 影响。列顶层 `fieldProps` 仅用于查询表单，不参与只读展示；`editable.fieldProps` 仅作用于编辑态。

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
