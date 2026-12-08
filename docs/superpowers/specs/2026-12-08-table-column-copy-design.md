# 表格列一键复制设计

## 背景

ProTable 目前没有列级别的复制能力。业务若要在只读单元格中复制数据，只能通过 `bodyCell` 插槽或 `customRender` 手动包裹 `ProClipboard`。

项目已有 `ProClipboard`：

- 基于 `@vueuse/core` 的 `useClipboard`。
- 使用 `window.parent ? window.parent.navigator : window.navigator`，已覆盖微前端 iframe 子应用场景。
- 复制成功/提示文案走现有国际化。
- 剪贴板不可用时返回原始插槽，不提供 `execCommand` 兜底。

`ProForm` 的只读字段已有 `copy` 布尔属性，并把 `ProClipboard` 包在只读内容外层；表格列复制沿用这套语义。

## 目标

为 ProTable 列新增 `copy?: boolean`：

- `true` 时，只读单元格整格点击即可复制原始单元格值。
- 复用 `ProClipboard`，因此天然支持微前端子应用复制、国际化提示和现有降级行为。
- 不改动搜索、编辑、`valueType`、`renderText`、`valueEnum` 的既有语义。

本设计只覆盖表格列复制。valueType 索引修复与日期时间格式化属于后续独立子项目。

## 非目标

1. 不支持自定义提示文案、复制图标、按行开关或复制函数。
2. 不支持复制展示文本；复制内容固定为原始单元格值。
3. 不支持编辑态复制。
4. 不合并 `column.tooltip` 与复制提示 Tooltip。
5. 不新增 `execCommand` 剪贴板降级。
6. 不改动 `ProClipboard` 组件本身。

## API

在 `ColumnType` 新增：

```ts
copy?: boolean
```

默认值 `false`。

用法：

```ts
{
  title: '邮箱',
  dataIndex: 'email',
  copy: true,
}
```

## 复制内容

复制的是 `dataIndex` 对应的原始值，在 `renderText`、`valueEnum`、`valueType` 之前取得，记为 `rawValue`。

序列化规则由新增纯函数 `toClipboardText(value)` 统一处理：

| 输入 | 剪贴板内容 |
| --- | --- |
| `null` / `undefined` / `''` | 不启用复制 |
| string | 原样 |
| number / boolean | `String(value)` |
| dayjs 有效对象 | `value.format('YYYY-MM-DD HH:mm:ss')` |
| 数组 / 普通对象 | `JSON.stringify(value)` |
| 其他 | `String(value)` |

序列化失败（例如循环引用）时不启用复制，单元格保持原样。

## 渲染与交互

实现位置：`packages/components/table/src/components/Body/BodyTextCell.ts`。

渲染流程：

1. 先按现有逻辑计算 `rawValue` 与展示值 `value`。
2. 按现有优先级生成默认只读单元格内容。
3. 在生成最终 `cellVNode` 后、外层 `BodyCellTooltip` 之前，若满足复制条件，则使用 `ProClipboard` 包装 `cellVNode`。
4. `ProClipboard` 会给被包装的 VNode 加 `onClick` 与 `cursor: pointer`，并提供复制提示。

启用复制需同时满足：

- 列配置 `copy === true`；
- 当前单元格不是编辑态；
- 未命中 `bodyCell` 插槽；
- 未命中 `customRender.children`；
- 不是内建序号列；
- `rawValue` 非空；
- `toClipboardText(rawValue)` 返回非空字符串；
- `ProClipboard` 可用（由组件自身判断）。

不启用复制时，渲染结果与当前版本完全一致。

## 微前端支持

不新增微前端通道或 `postMessage` 协议。直接复用 `ProClipboard` 中已有的父窗口 navigator 选择逻辑：

```ts
navigator: window.parent ? window.parent.navigator : window.navigator
```

因此表格列复制在主应用与 iframe 子应用中行为一致。

若微前端环境禁用了剪贴板 API，`ProClipboard` 会返回原始单元格内容，不抛错。

## Tooltip 兼容

- 复制提示由 `ProClipboard` 内部 Tooltip 提供。
- 列级 `column.tooltip` 由 `BodyCellTooltip` 提供。
- 两者同时开启时两层 Tooltip 独立工作；1.0 不做合并或互斥处理。

## 测试计划

### 单元测试

新增 `toClipboardText` 测试，覆盖：

- 空值不复制；
- 字符串、数字、boolean；
- dayjs 有效对象；
- 数组、对象；
- 循环引用等序列化失败场景。

### 回归验证

- `pnpm test:unit`
- `pnpm lint`
- `pnpm typecheck`
- `pnpm docs:build`
- `pnpm build`

## 文档与示例

需要同步：

- `docs/component/table.md`：Column API 新增 `copy`，补充一键复制说明。
- `docs/examples/table/value-type.vue` 或新增复制示例：展示 `copy: true`。
- `.codebuddy/skills/pro-design-components/docs/table.md`
- `.codebuddy/skills/pro-design-components/demo/table.md`
- `.agents/skills/pro-design-components/docs/table.md`
- `.agents/skills/pro-design-components/demo/table.md`

文档需明确：复制原始值、编辑态不复制、自定义渲染不复制、微前端由 `ProClipboard` 支持。

## 后续子项目

- 子项目 B：修复 valueType `index` / `indexBorder` 的空值与分页序号问题。
- 子项目 C：新增 `dateTime`、自定义日期格式与 string/Date 输入支持。
