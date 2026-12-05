# 可编辑表格值处理与交互修复设计

日期：2026-12-05

## 背景

ProTable 的 `editable` 在 1.6.0 后暴露出一批遗留问题，影响可用性：

1. 日期组件要求用户用 dayjs 对象包裹数据，但业务数据通常是字符串，且普通渲染会把 dayjs 对象过滤成空白。
2. 列的 `customRender` 与可编辑配置协作不清晰；数组、boolean、dayjs 等非文本值在普通渲染下显示异常。
3. Switch / Checkbox / RadioGroup 等非填充组件点击后立即退出编辑态，且传给 `onChange` 的是事件对象而非实际值。
4. `singleActive` 完全覆盖 `keepEdit` / `defaultEdit`，无法让某些列常驻编辑。

## 目标与非目标

**目标**

- 日期类字段在数据层（输入与输出）统一使用字符串，编辑组件内部仍可用 dayjs，用户无需感知。
- 可编辑列普通渲染对常见非文本值有合理默认展示，`customRender` 仍优先且不影响编辑态。
- 非填充组件点击后保持编辑态，直到激活其他单元格；`onChange` 拿到实际值。
- `singleActive` 下 `keepEdit: true` 的列常驻编辑，不参与单激活清理与失焦退出。

**非目标**

- 不改变 `singleActive` 的核心语义（默认仍只激活一个普通单元格）。
- 不改变行编辑（`mode: 'row'`）模式的行为。
- 不引入新的日期库；继续使用 antd 依赖的 dayjs。

## 架构

采用集中式值转换层：在 `utils/editable.ts` 新增日期转换、展示值格式化、change 事件值提取等纯函数；`BodyEditCell`、`BodyTextCell`、`useEditable`、`BodyCell` 仅调用这些工具并做最小判断。这样 4 类问题共用一套值语义，便于单测。

## 详细设计

### 1. 日期组件字符串化

**组件分类与默认格式**

- `DatePicker`：`YYYY-MM-DD`
- `TimePicker`：`HH:mm:ss`
- `RangePicker` / `TimeRangePicker`：字符串数组，元素格式分别为 `YYYY-MM-DD` / `HH:mm:ss`

组件名识别沿用 `getComponentName`，支持 `A` 前缀与无前缀写法。

**编辑态值流**

- 输入：若组件为日期类且数据值是字符串（或字符串数组），用 dayjs 解析后传给组件；已是 dayjs 则原样使用。
- 输出：`onUpdate:value` 回调中把 dayjs（或数组）格式化回字符串（或字符串数组）再写入 `editValue`。
- 格式来源：`editable.props.format`，未配置时用上述默认格式。RangePicker 的 `format` 同时作用于数组两端。
- 空字符串仍按现有规则转为 `undefined`，placeholder 正常显示。

**普通渲染**

- 数据层是字符串时直接显示。
- 若历史数据为 dayjs 对象，按默认格式显示字符串（见第 2 节默认展示）。

**示例调整**

- `form/editable-components.vue` 与 `table/editable-single-active.vue` 的日期字段改为字符串初始化，去掉 dayjs 包裹。

### 2. customRender 与默认展示

**普通渲染优先级（保持不变）**

1. `bodyCell` 插槽的有效 VNode
2. `customRender` 返回的 `children`
3. `valueEnum` 映射（Badge / Tag / 文本）
4. 内置默认展示（新增）
5. 空值显示 `columnEmptyText`（默认 `-`）

**内置默认展示规则**

- 数组：逐项先按原值查 `valueEnum[item]`，未命中再按 `String(item)` 查；命中则取 `text`，否则用 `String(item)`，以 `、` 连接。
- boolean：`true` → `是`，`false` → `否`。
- dayjs 对象：按第 1 节默认格式输出字符串。
- 其他对象：维持现状（不直接渲染，交给 `customRender` 或 `valueEnum`）。

**编辑态**

- 维持现状：`customRender` 的 `props` 仍透传到单元格外层 div，`children` 不覆盖表单组件。

### 3. 非填充组件不失活 + 修正值

**组件范围**

`NON_FILL_COMPONENTS` 中的交互类组件：Switch、Checkbox、CheckboxGroup、RadioGroup、Rate。Mentions 是输入类，继续沿用失焦退出。

**退出规则**

- 上述组件的 `handleFocusOut` 不执行退出（无论 `relatedTarget` 如何）。
- 它们仍会在两种情况下退出：点击其他单元格时由 `startEdit` 的清理逻辑关闭；校验失败时保持编辑态。

**值修正**

- `onEditChange` 新增事件值提取：
  - Checkbox：`event.target.checked`
  - RadioGroup：`event.target.value`
  - CheckboxGroup / Rate：沿用 `onUpdate:value` 已写入的值
- 用户配置的 `editable.props.onChange` 与 `editable.on.onChange` 收到的是提取后的实际值，而不是事件对象。

### 4. keepEdit 在 singleActive 下常驻

**生效范围**

- `keepEdit: true` 的列：`singleActive` 下常驻编辑。
- `defaultEdit: true`：仍被 `singleActive` 忽略，仅作为首次进入编辑的触发，不常驻。

**改动点**

- `BodyCell.isEditing`：`singleActive` 分支先判断 `config.keepEdit`，为 true 时常驻显示。
- `BodyEditCell.handleFocusOut`：`persistent`（由 `keepEdit` 计算）单元格不退出。
- `useEditable.startEdit` 的清理逻辑：排除 `persistent` 单元格，不主动关闭。
- `useEditable.exitCellEdit`：保留 `persistent` 注册，避免常驻列从 `editingCells` 中消失导致 `validateAll()` 漏校验。

## 测试计划

- 纯函数单测：日期字符串 ↔ dayjs 转换、各格式默认值与 `format` 覆盖、展示值格式化（数组 / boolean / dayjs）、change 事件值提取、`collectOtherEditingCells` 排除 persistent。
- 组件/浏览器端到端（使用文档示例）：
  - 日期字段普通渲染与编辑切换后均为字符串，格式正确；清空显示 placeholder。
  - 选项列用 `valueEnum`：普通渲染显示文本，编辑下拉显示相同文本。
  - Switch / Checkbox / RadioGroup 点击后保持编辑态，切到其他单元格才退出；`onChange` 收到实际值。
  - `keepEdit: true` 列在 `singleActive` 下常驻；点击其他单元格不受影响；`validateAll()` 仍覆盖它。
- 全量回归：`pnpm test:unit`、`pnpm lint`、`pnpm typecheck`、`pnpm docs:build`。

## 风险与边界

- dayjs 是 antd 的传递依赖，转换层需要显式 import；若构建环境无 dayjs，需要确保依赖可用。
- RangePicker 的 `format` 覆盖需同时作用于数组两端，避免只格式化首元素。
- `keepEdit` 列常驻意味着 `singleActive` 下可能出现多个表单项，这是用户明确选择的例外，需在文档中说明。
