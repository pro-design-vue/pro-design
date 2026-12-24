# ProTable valueType 独立文档与映射关系修正设计

## 背景与问题

`docs/component/table.md` 的「valueType 与编辑、搜索的映射」表（第 572-611 行）把四条链路混成三列，并把「列头 filter 不支持」误写成「搜索表单无对应控件」，导致 `radioGroup`、`checkboxGroup`、`color`、`textarea`、`password`、`digitRange` 等行的描述与代码不符。此前已修正 `radioGroup` / `checkboxGroup` 两行，仍需系统性梳理并拆出独立文档页。

## 代码事实（四条链路）

| 链路 | 推导入口 | 映射来源 | 无匹配时 |
| --- | --- | --- | --- |
| 只读展示 | `formatWithValueType`（`packages/components/table/src/utils/valueType.ts`） | `formatWithValueTypeInternal` 分支 | 原样 `formatDisplayValue` |
| 可编辑 `editable.fieldType` | `resolveEditableEditor` → `getEditableFieldTypeFromValueType`（`utils/editable.ts` 128-141） | `EDITABLE_FIELD_COMPONENT_MAP`（91-111） | `text`（`normalizeEditableFieldType`） |
| 搜索表单 `search.fieldType` | `Table.tsx` 282 行 `item.search?.fieldType ?? getEditableFieldTypeFromValueType(valueType)` | 同上（与可编辑共用） | `text`（`FormItem.tsx` 117 行） |
| 列头 `filter.fieldType` | `resolveFilterFieldType`（`utils/util.ts` 402-412） | `VALUE_TYPE_TO_FIELD_TYPE`（372-396） | `text` |

关键点：

1. 可编辑与搜索表单**共用** `getEditableFieldTypeFromValueType`，推导结果必然一致；显式 `editable.fieldType` / `editable.component` / `search.fieldType` 优先级最高。
2. `VALUE_TYPE_TO_FIELD_TYPE` 仅覆盖 23 项，不含 `rate`、`slider`、`color`、`index`、`indexBorder`、`avatar`、`image`、`progress`，这些在列头 `filter` 中回退 `text`。
3. `textarea` / `password` / `color` 在搜索表单中有对应 `ProField` 组件（`FieldTextarea` / `FieldPassword` / `FieldColor`），但列头 `filter` 没有；这类长文本/密码列通常不作为搜索条件，建议 `hideInSearch: true`。

## 全量映射表（31 个 valueType，四链路如实分列）

| valueType | 只读展示 | editable.fieldType | search.fieldType | filter.fieldType | 备注 |
| --- | --- | --- | --- | --- | --- |
| `text` | 原样展示 | `text` | `text` | `text` | 默认值 |
| `textarea` | 原样展示长文本 | `textarea` | `textarea` | `text` | 通常配 `hideInSearch: true`；列头筛选回退 `text` |
| `password` | 固定掩码 `••••••` | `password` | `password` | `text` | 通常配 `hideInSearch: true`；列头筛选回退 `text` |
| `digit` | 数字千分位 | `digit` | `digit` | `digit` | |
| `digitRange` | 数字区间 | `text` | `text` | `digitRange` | 可编辑/搜索无区间推导，回退 `text` |
| `percent` | 小数转百分比 | `digit` | `digit` | `digit` | 编辑/搜索/筛选按 `digit` 处理 |
| `second` | 秒数转可读时长 | `digit` | `digit` | `digit` | 编辑/搜索/筛选按 `digit` 处理 |
| `money` | ¥ 千分位金额 | `digit` | `digit` | `digit` | 编辑/搜索/筛选按 `digit` 处理 |
| `code` | 行内代码样式 | `text` | `text` | `text` | 无对应编辑器 |
| `jsonCode` | `JSON.stringify` 块级代码 | `text` | `text` | `text` | 无对应编辑器 |
| `select` | 从 `valueEnum` 反查单项文本 | `select` | `select` | `select` | 需要 `valueEnum` |
| `radioGroup` | 从 `valueEnum` 反查单选文本 | `radioGroup` | `radioGroup` | `radioGroup` | 需要 `valueEnum` |
| `checkboxGroup` | 从 `valueEnum` 反查多选文本，以 `、` 连接 | `checkboxGroup` | `checkboxGroup` | `checkboxGroup` | 需要 `valueEnum` |
| `switch` | `是` / `否` | `switch` | `switch` | `switch` | |
| `treeSelect` | 递归反查树节点文本 | `treeSelect` | `treeSelect` | `treeSelect` | 数据源支持 `children` / `options` / `treeData` |
| `cascader` | 反查级联路径 | `cascader` | `cascader` | `cascader` | 数据源支持 `children` / `options` |
| `date` | `YYYY-MM-DD` | `date` | `date` | `date` | |
| `dateRange` | `YYYY-MM-DD ~ YYYY-MM-DD` | `dateRange` | `dateRange` | `dateRange` | |
| `dateTime` | `YYYY-MM-DD HH:mm:ss` | `date` | `date` | `date` | 无独立编辑器，回退 `date` |
| `dateTimeRange` | `YYYY-MM-DD HH:mm:ss ~ YYYY-MM-DD HH:mm:ss` | `dateRange` | `dateRange` | `dateRange` | 无独立编辑器，回退 `dateRange` |
| `fromNow` | 相对时间 | `date` | `date` | `date` | 只读展示为相对时间，其余回退 `date` |
| `time` | `HH:mm:ss` | `time` | `time` | `time` | |
| `timeRange` | `HH:mm:ss ~ HH:mm:ss` | `timeRange` | `timeRange` | `timeRange` | |
| `color` | 18×18 色块 + 色值 | `color` | `color` | `text` | 列头筛选无 color 控件，回退 `text` |
| `rate` | 紧凑只读星级，支持半星 | `rate` | `rate` | `text` | 列头筛选回退 `text` |
| `slider` | 只读进度条 + 数值 | `slider` | `slider` | `text` | 列头筛选回退 `text` |
| `index` | 当前行序号（跨页连续） | `text` | `text` | `text` | 展示型，通常配 `hideInSearch: true` |
| `indexBorder` | 浅蓝 pill 行序号 | `text` | `text` | `text` | 展示型，通常配 `hideInSearch: true` |
| `avatar` | Ant Design Vue `Avatar` | `text` | `text` | `text` | 展示型，通常配 `hideInSearch: true` |
| `image` | Ant Design Vue `Image` | `text` | `text` | `text` | 展示型，通常配 `hideInSearch: true` |
| `progress` | Ant Design Vue `Progress` | `text` | `text` | `text` | 展示型，通常配 `hideInSearch: true` |

## 文档与菜单结构调整

1. **侧边栏**：`docs/.vitepress/config/sidebar.ts` 在 `{ text: 'ProTable - 可编辑表格', link: '/table-editable' }` 下方新增 `{ text: 'ProTable - valueType 展示类型', link: '/table-value-type' }`。
2. **新文档页**：`docs/component/table-value-type.md`，包含：
   - 概述：`valueType` 只决定只读展示；编辑、搜索表单、列头筛选各自按上表独立推导，显式配置优先；
   - 上表全量映射关系（含备注与推导规则）；
   - 分类说明：只读渲染、选项来源与 `valueEnum`、函数式 `valueType`、覆盖优先级（`customRender` / `bodyCell` 优先于 `valueType`）、国际化与日期格式、`hideInSearch` 建议；
   - 各分类对应的 `:::demo` 示例。
3. **示例目录**：新建 `docs/examples/table-value-type/`（VitePress 插件 `markdown-transform.ts` 按 `componentId` 自动导入 `docs/examples/<componentId>/*.vue`），至少包含：
   - `display.vue`：全量只读展示（由现有 `docs/examples/table/value-type.vue` 迁移/演进，覆盖文本与数值、选择类、树与级联、日期时间、展示型、函数式）；
   - `mapping.vue`：四链路映射对照示例（可编辑单元格 + 搜索表单 + 列头筛选，展示自动推导与显式覆盖、`hideInSearch`）；
   - `functional.vue`：函数式 `valueType` 示例（可并入 `display.vue`，视篇幅）。
4. **`docs/component/table.md`**：将第 534-670 行的 valueType 大段内容收敛为「只读展示类型（valueType）」概述 + 完整映射表引用链接 `/component/table-value-type`，避免两份文档重复且不一致；保留列配置总表中 `valueType` 一行及 `dateFormatter` 等通用说明。
5. **Skill 同步**（项目约定）：新增 `.codebuddy/skills/pro-design-components/docs/table-value-type.md` 与 `.agents/skills/pro-design-components/docs/table-value-type.md`（精简映射表与规则，无 :::demo），同步更新两处 `table.md` 的对应段落，并补充两处 `SKILL.md` 的组件 → 参考文件映射表条目。

## 验证

- `pnpm docs:build`：确保新 md、示例自动导入、侧边栏链接可用；
- `node --test scripts/__tests__/componentDocs.test.ts`：确保公开文档及两份 skill 副本仅从 `pro-design-vue` 导入；
- 检查两处 skill 副本与 `docs/component/` 的一致性。
