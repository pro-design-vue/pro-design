# 表格 valueType 基础展示能力设计

日期：2026-12-08

## 背景

当前 ProTable 列顶层已有 `fieldType`，用于查询表单控件生成；只读展示主要依赖 `valueEnum`、`renderText` 和编辑态配置推导的日期格式。用户希望在 1.0 中新增 `valueType` 基础能力，用于描述列的只读展示类型。

本次是**增量能力**，不是 2.0 破坏性替换：

- 保留 `fieldType`，搜索表单继续使用它。
- 新增 `valueType`，只驱动只读单元格展示。
- 编辑态继续沿用 `editable.fieldType` / `editable.component`。

## 目标与非目标

**目标**

- 在列配置上新增 `valueType`。
- `valueType` 只用于只读单元格展示。
- 支持字符串形式和函数形式；函数形式用于按行数据决定展示类型。
- 支持一组表格内置展示类型：文本、数字、日期、选择、状态、头像、图片、进度等。
- `valueEnum` 文本映射继续复用现有逻辑。
- `render` / `renderText` 优先级高于 `valueType`。
- 保持 `fieldType` 和查询表单行为完全不变。
- 同步补充文档和两处 skill 文档 / 示例。

**非目标**

- 不替换、不删除、不迁移 `fieldType`。
- 不让 `valueType` 驱动搜索表单。
- 不改变编辑态；不改 `editable.fieldType` / `editable.component`。
- 不实现全局 `dateFormatter`。
- 不实现 `valueTypeMap` 或全局覆盖机制。
- 不实现 Pro Components 的 schema 布局类型：`formSet`、`formList`、`group`、`divider`、`dependency`、`upload*`、`editor`。

## 决策摘要

| 主题 | 决策 |
| --- | --- |
| API | 新增列顶层 `valueType` |
| 兼容 | 完全保留 `fieldType`，不迁移、不警告、不删除 |
| 搜索 | 保持使用 `fieldType`，`valueType` 不参与 |
| 展示 | `valueType` 驱动只读 renderer |
| 编辑态 | 不变，仍由 `editable.fieldType` / `editable.component` 驱动 |
| 函数形式 | 支持 `(record, type) => valueType`，仅用于展示 |
| 优先级 | `render` / `renderText` > `valueType` > 原展示逻辑 |
| valueEnum | 继续复用现有文本映射 |

## 架构

### 1. 类型层

在 `packages/components/table/src/components/interface.ts`：

```ts
valueType?: ValueType | ValueTypeResolver
```

`fieldType` 继续来自 `ProFormItemType`，不做任何 Omit 或迁移。

### 2. 工具层

新增 `packages/components/table/src/utils/valueType.ts`：

- `ValueType`
- `ValueTypeResolver`
- `normalizeValueType()`
- `resolveValueType()`
- `normalizeDisplayOptions()`
- `formatWithValueType()`

该模块只负责展示，不提供搜索映射函数。

### 3. 展示层

在 `BodyTextCell.ts`：

- 读取 `column.valueType`
- 解析函数形式
- 读取 `column.valueEnum` 或 `fieldProps.options`
- 调用 `formatWithValueType`
- 保留 `render` / `renderText` 的最高优先级

## 支持的 valueType

**文本与数值**

- `text`
- `password`
- `textarea`
- `digit`
- `digitRange`
- `percent`
- `second`
- `code`
- `jsonCode`

**选择类**

- `select`
- `checkboxGroup`
- `radioGroup`
- `switch`
- `rate`
- `slider`

**树与级联**

- `treeSelect`
- `cascader`

**日期时间**

- `date`
- `dateRange`
- `time`
- `timeRange`

**展示型**

- `color`
- `index`
- `indexBorder`
- `avatar`
- `image`
- `progress`

未列出的值退化为原有展示逻辑。

## 展示规则

| valueType | 只读展示 |
| --- | --- |
| `text` / `textarea` / `code` / `jsonCode` | 文本展示 |
| `password` | 掩码 |
| `digit` / `digitRange` | 数字或区间 |
| `percent` | 百分比 |
| `second` | 可读时长 |
| `select` / `treeSelect` / `cascader` | label 反查 |
| `checkboxGroup` | 数组 label 以 `、` 连接 |
| `radioGroup` | 单 label |
| `switch` | `是 / 否` |
| `rate` / `slider` | 数字或星级 |
| `date` / `dateRange` / `time` / `timeRange` | 按默认格式展示 |
| `color` | 色块 + 色值 |
| `index` / `indexBorder` | 行序号 |
| `avatar` / `image` / `progress` | 对应展示组件 |

日期默认格式：

- `date` / `dateRange`：`YYYY-MM-DD`
- `time` / `timeRange`：`HH:mm:ss`

`renderText` 返回的文本仍可继续传给 `valueType` 格式化；`cellRender.children` 和 `render` 仍优先于内置展示。

## 文档

只新增内容，不迁移旧字段：

- `docs/component/table.md`：新增 `valueType` API 与展示示例
- `docs/examples/table/demo.vue` 或新增示例：展示 valueType 只读渲染
- `.codebuddy/skills/pro-design-components/docs/table.md`
- `.codebuddy/skills/pro-design-components/demo/table.md`
- `.agents/skills/pro-design-components/docs/table.md`
- `.agents/skills/pro-design-components/demo/table.md`

原文档中的 `fieldType` 搜索说明保持不变。

## 测试计划

- 单测：
  - `normalizeValueType`
  - `resolveValueType` 函数形式
  - `normalizeDisplayOptions`
  - `formatWithValueType` 日期、百分比、valueEnum、空值
- 浏览器：
  - `valueType: 'date'` 单元格只读展示为 `YYYY-MM-DD`
  - `valueType: 'percent'` 展示百分比
  - `valueType: function` 按行展示不同类型
  - 搜索表单仍按 `fieldType` 生成，不受 `valueType` 影响
  - 编辑态仍按 `editable.fieldType` / `editable.component` 工作
- 全量回归：`pnpm test:unit`、`pnpm lint`、`pnpm typecheck`、`pnpm docs:build`、`pnpm build`

## 风险与边界

- `valueType` 不影响搜索，避免与 `fieldType` 产生双入口和优先级问题。
- `valueType` 不影响编辑态，避免与刚完成的 `editable.fieldType` 设计冲突。
- 展示 renderer 不依赖 Form 上下文。
- 不删除 `fieldType`；2.0 替换另做设计。
