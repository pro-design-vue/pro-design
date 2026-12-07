# 可编辑表格选项类组件增强设计

日期：2026-12-07

## 背景

ProTable editable 的选项类组件仍有几处不一致，影响可用性：

1. CheckboxGroup / RadioGroup 未与 Select 对齐：valueEnum 转换忽略 `value` 字段；request 不配 `dependencies` 时永远不触发。
2. 全部选项类组件（Select / TreeSelect / Cascader / CheckboxGroup / RadioGroup / AutoComplete）都应有 request 能力，无 `dependencies` 时在激活时加载一次。
3. 无边框组件（CheckboxGroup / RadioGroup / Switch / Rate）缺少 1px 边距。
4. Rate 左侧有 antd 默认 `padding-left: 20px`，右侧距单元格边缘 15px，视觉上"左右边距太大"。
5. 值-显示文本分离的组件（Select / TreeSelect / Cascader / RadioGroup / CheckboxGroup），选择后只写值字段，没有把显示文本带回同行的 `${dataIndex}Text` 字段。

## 目标与非目标

**目标**

- 所有选项类组件统一支持 valueEnum 自动生成选项、request 异步加载（含无 dependencies 场景）。
- 无边框组件根部统一 1px margin；Rate 消除 antd 默认 20px 左 padding，改为左右各 1px。
- 选择类组件值变化时，同步把显示文本写入同行 `${dataIndex}Text` 字段。

**非目标**

- 不改变值字段本身的数据结构（仍是 value / value[]）。
- 不在初始渲染时回填 `${dataIndex}Text`（只覆盖用户选择后的写入）。
- 不改变行编辑模式（`mode: 'row'`）的行为。

## 架构

新增纯函数集中处理"选项归一化"与"值→文本提取"：

- `utils/editable.ts`：修复 `parsingValueEnumToArray` 的 value 取值；新增选项反查文本工具 `extractOptionText`。
- `BodyEditCell.tsx`：在现有 `options` / `requestOptions` 链路上扩展触发条件；`updateEditRow` 同时写值字段与文本字段。
- `table.less`：无边框组件 1px margin、Rate padding 覆盖。

## 详细设计

### 1. valueEnum 与选项归一化

- `parsingValueEnumToArray`（`BodyEditCell.tsx`）：选项的 `value` 优先取 `ValueEnumType.value`（当其为非 null 的 string/number），否则回退到 key；`label` / `text` 仍取 `ValueEnumType.text`。
- `options` 优先级维持：`request 结果 > props.options > valueEnum`。
- 选项 Shape 统一为 `{ label: string, value: string|number, disabled?: boolean }`，request 结果与 props.options 已是该形状，无需转换。

### 2. request 支持（全部选项类组件）

- 适用组件：Select / TreeSelect / Cascader / CheckboxGroup / RadioGroup / AutoComplete。
- 触发条件：
  - 有 `dependencies`：维持现状，依赖变化时触发 `requestOptions`（构造参数含 `rowKey` + 依赖字段）。
  - 无 `dependencies`：在单元格激活（`onMounted`）时触发一次 `requestOptions`。
- `loading` 传递：对有 `loading` prop 的组件（Select / TreeSelect / Cascader / AutoComplete）照常传；对 CheckboxGroup / RadioGroup 传 `disabled={loading}`，避免加载中可点击。
- `editable-request.ts` 缓存机制不变（WeakMap + 参数 key）。

### 3. 无边框组件 1px 边距

在 `table.less` 的 `&-cell-editing` 块中，给 CheckboxGroup / RadioGroup / Switch / Rate 的根元素加 `margin: 1px`，不强制撑满宽高（保持紧凑、可换行）。

### 4. Rate 左右边距

- 在 `table.less` 的 `&-rate` 规则中覆盖 antd 默认 `padding-left: 20px`，改为 `padding: 0 1px`（左右各 1px）。
- 星条保持自然宽度左对齐，不在右侧强行撑满（右侧空白来自星条本身宽度，属正常）。

### 5. `${dataIndex}Text` 显示文本字段

**文本提取工具** `extractOptionText(value, options, kind)`（纯函数）：

- 输入：`value`（单值或数组）、`options`（统一 shape）、组件 kind。
- 输出：显示文本字符串；数组以 `、` 连接，数组中未匹配到选项的字符串/数字项回退为原始值文本。
- 优先取 antd onChange 的 args 中的 option/labelList/selectedOptions（Select / TreeSelect / Cascader），回退从 `options` 按 value 反查 `label`（RadioGroup / CheckboxGroup / valueEnum / request 结果）。
- Cascader 嵌套 options：递归查找路径，取路径上各节点 label 以 ` / ` 连接；原生路径数组按单条路径处理，不按多值展开。
- TreeSelect：从 `treeData` 递归查找 `title` 或 `label`。
- 单值找不到文本时：清除当前行的 `${dataIndex}Text`；数组中未匹配的字符串/数字项按原始值文本写入。

**写入链路**：

- `BodyEditCell.tsx` 的 `updateEditRow`：在写 `dataIndex` 值的同时，若当前组件是选择类且能提取到文本，写 `row[`${dataIndex}Text`] = text`。
- 触发时机：值变化时（`onUpdate:value` 回调与 `onEditChange`）自动写入，与值字段同步。
- 初始渲染不回填：watch 回填 `editValue` 时不写文本字段。
- `EditableChange` / `getEditData` 保持不变（仍只描述值字段变更），文本字段作为附带写入。

## 测试计划

- 纯函数单测：
  - `parsingValueEnumToArray` 优先取 `value` 字段、回退 key。
  - `extractOptionText`：valueEnum / options / treeData / cascader 嵌套、数组连接、找不到文本。
- 组件/浏览器端到端（文档示例）：
  - CheckboxGroup / RadioGroup 用 valueEnum 显示正确选项，选择后值正确。
  - 6 类选项组件各自配 request（无 dependencies）激活时加载一次。
  - CheckboxGroup / RadioGroup / Switch / Rate 编辑态左右各 1px。
  - Rate 左侧不再有 20px padding，星星贴近单元格左边。
  - Select / TreeSelect / Cascader / RadioGroup / CheckboxGroup 选择后，同行 `${dataIndex}Text` 字段正确写入（数组用 `、`）。
- 全量回归：`pnpm test:unit`、`pnpm lint`、`pnpm typecheck`、`pnpm docs:build`。

## 风险与边界

- `ValueEnumType.value` 与 key 不一致时：选项的提交值以 `ValueEnumType.value` 为准（缺省回退 key）。为避免普通渲染与编辑态不一致，`formatDisplayValue` 的 valueEnum 查找顺序改为：先按 `String(value)` 直接取 key，未命中时遍历 valueEnum 各项、按 `item.value`（非 null 时）匹配 value 并取其 text。这样 key 与 value 两种形态都能正确显示文本。
- `${dataIndex}Text` 字段写入可能触发 `dataSource` 更新事件；需确保不与 `clearEdit()` 冲突（沿用现有"不回写 dataSource"约定）。
- AutoComplete 是输入+选项混合组件，其 request 返回的 options 用于下拉建议，`extractOptionText` 对自由输入值可能找不到文本——此时清除 Text 字段，符合预期。
