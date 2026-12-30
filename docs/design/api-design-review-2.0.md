# Pro Design Vue 2.0 全库 API 设计合理性审查报告

> 日期：2026-12-25 · 全量审查并在 2.0 落地修复
> 范围：15 个顶层组件目录、23 个具名注册组件（ProTable 109+8 props、Form 家族 5 个布局 + 28 类字段、其余 13 个轻组件），以及全局安装器、`global.d.ts`、Resolver、ConfigProvider
> 对标：Ant Design Vue 4、Naive UI、Element Plus、Vxe Table

---

## 一、总体结论

**判断：审查阶段发现的问题已按「2.0 即为大变更，不留到后续小版本」的要求全量修复。** 全文所列 P0 契约缺陷、P1 受控协议与一致性缺陷、P2 类型/透传/副作用问题均在 2.0 源码中落地，并补充回归测试与迁移说明；不再划分「留 3.0」项。

| 维度 | 审查时评价 | 2.0 修复后 | 关键证据 |
|---|---|---|---|
| API 收敛度 | 中上 | 中上 | 2.0 移除旧 filter/sort/sticky/summary 兼容 API，`open` + `defineModel` 统一浮层显隐 |
| 契约正确性 | **偏弱** | **已修齐** | ProIcon 注册名、Table `@data-change`、14 处死 emits/死 prop、5 处 `TableExposeType` 失配、Button/Modal/Drawer emit 通道全部修复并有契约测试 |
| 跨组件一致性 | 中等偏弱 | **已对齐** | 事件通道统一 emit、浮层 `close`/`fullScreen` 与命令式 expose 统一、全局合并统一 `??`、Form layout 默认值与 ProLayout JSDoc 对齐 |
| 类型设计 | 偏弱 | **已收紧** | `@internal` 标注公开边界、补齐引用类型导出、`ValueStatus`/`customRender`/`filterIcon`/`TableExposeType` 签名收紧 |
| 边界与副作用 | 中等 | **已治理** | `dayjs.locale`、模块级 DOM 读取、自增计数器、timer 清理、props 原地修改、用户 `style`/`onPressEnter`/插槽覆盖均已修正 |

**一句话结论**：2.0 的 API 现已达到「声明即生效、受控规则可预测、类型与实现相符、副作用可控」的工程化级别；保留的设计取舍（如 `ProTable` 一体化 props 表面积、预编译 CSS 前缀固定为 `pro`）在文档中如实标注。

---

## 二、全库 API 盘点

### 2.1 三个集群的规模

| 集群 | 组件 | API 规模 |
|---|---|---|
| Table | `ProTable` + 4 静态子组件 | 117 props（`baseTableProps` 109 + 门面 8）、8 组 `onUpdate:*`、7 个 `onXxxChange`、12 内核 emits、28 expose、~100 公开类型、列级 `ColumnType` ~50 字段 |
| Form | `ProForm` / `ProDrawerForm` / `ProModalForm` / `ProQueryFilter` / `ProStepsForm` | `ProForm` 约 70 顶层 props（4 次展开 `baseFormProps`）、28 个 `ProFieldType`（24 项映射）、13 个 expose 方法、`FormList` 30 props |
| 轻组件 | 其余 13 个 | 单组件 0–33 props；`ProLayout` 33 props + 5 `defineModel` + 11 slots；仅 `ProCounter`/`ProCropper` 有 expose |

### 2.2 全局契约

`component.ts:37-61`、`resolver.ts:9-33`、`typings/global.d.ts:10-34` 三份清单的 23 个组件名完全一致，Resolver 覆盖全部 23 项；这是全库一致性最好的部分。但 `make-installer.ts:13-24` 仅 `app.use(c)`，**未注册 `packages/directives` 导出的 `v-resize` / `v-cellResize`**，导致主入口重导出的指令在 `app.use(ProDesign)` 后不可用。

---

## 三、设计亮点（应保留）

1. **浮层显隐统一**：`ProModal`、`ProDrawer` 均用 `defineModel<boolean>('open', {default:false})`，`ProLayout` 5 个布尔模型、`ProPage.activeKey` 亦用 `defineModel`，全库无遗留 `visible` 主通道（仅 `ProDrawer` 继承 antd 类型时未 `Omit` deprecated `visible`）。
2. **全局配置合并规则已统一到 `??`**：`ProTable` / `ProModal` / `ProDrawer` / `ProForm` 均为「实例显式值 > 全局 > 默认」，`ProConfigProviderProps.table` 的 21 个字段全部被 `ProTable` 实际消费（无死配置）。
3. **Table 2.0 收敛到位**：过滤归一到 `column.filter + customFilterDropdown`，`SortOrder = 'desc'|'asc'|null`、`sticky` 对象、`summaryPosition` 归一，消除双轨兼容包袱；`ProTable` 28 项 expose 与 `TableExposeType` 28 字段名称逐一对应。
4. **form ↔ table 运行时解耦**：form 侧仅保留 2 条 `import type`，运行时由 `table/index.ts:134` 反向注册，消除 TDZ 风险。
5. **按需引入完整**：10 个组件级 `style/index.ts` + `ProDesignVueResolver` + Resolver 23 项映射 + 对齐的 `sideEffects`，与 Element Plus 的 `unplugin-vue-components` 模式一致。

---

## 四、不合理项清单（按严重度）

### P0：契约正确性缺陷（声明的 API 实际失效 / 类型与实现相悖）

| # | 问题 | 证据 | 影响与建议 |
|---|---|---|---|
| P0-1 | **ProIcon 全局注册名退化**：未声明 `name`，SFC 推断为 `Icon`，`withInstall` 用 `comp.name` 注册，实际全局是 `<Icon>`，而 `global.d.ts:13` 声明 `<ProIcon>` | `icon/src/icon.vue:8-29`、`utils/install.ts:17`、`typings/global.d.ts:13` | 全局注册 `<ProIcon>` 无效；补 `defineOptions({ name: 'ProIcon' })` |
| P0-2 | **Table `@data-change` 事件失效**：门面 `emits` 仅 `['keydown']`，模板 `@data-change` 落入 `attrs` 透传到根 `<div>`，永不触发；仓库示例与文档却在使用 | `Table.tsx:53,459`、`interface.ts:644`、`docs/examples/table/editable-lifecycle.vue:138`、`docs/component/table.md:1009` | 补 `emits: ['data-change']` 并绑定 `onDataSourceChange`，或统一改为 `onDataChange` 并修文档 |
| P0-3 | **Table 事件双通道 + 空声明**：内核声明 12 个 `emits`，但 `update:filters`/`update:sorters` 从不 `emit`（只直调 `props['onUpdate:*']`），`updateSelectedRowKeys` 为死函数；`INTERNAL_TABLE_OMIT_KEYS` 只 omit 3 个 `onUpdate:*`，其余 5 个仍下传内核且 `showAlert` 系列内核完全未消费 | `ProTableCore.vue:39-52`、`Table.tsx:40-46,263`、`useProTableCore.ts:326,339,353-362,575-581`、`useTableInteractions.ts:207-209` | 同一事件两套出口、部分链路死路径；统一为「props 回调」或「emit」单一通道 |
| P0-4 | **死 emits / 死 prop 共 14 处**：`FormList`/`FormListContainer` 的 `after-add`/`after-remove`、`FormListItem` 的 `remove`/`copy`、`FieldDigitRange` 的 `update:value`/`change`、`FieldCheckbox` 的 `change` 均声明不触发；`QueryFilter` 的 `onCollapse`/`onResize`、`ProButton.onClick`、`Table.dropdownPrefixCls`/`virtualMaxCount`/`hasContextmenuPopup` 无消费者 | `FormList.tsx:177`、`FormListContainer.tsx:143`、`FormListItem.tsx:109`、`FieldDigitRange.tsx:61`、`FieldCheckbox.tsx:18`、`props.ts:269,273`、`Button.tsx:117,123`、`interface.ts:285,298,554` | 用户按文档写 `@after-add` / `:on-collapse` 静默无效；要么接通、要么在 2.0 明确删除并写进迁移指南 |
| P0-5 | **TableExposeType 5 处签名失配 + ProCore 强转丢 emits**：`scrollTo` 强制 `behavior` 且 `string` 入参会崩溃；`scrollLeft`/`scrollTop`/`bodyRef`/`formAction` 实际是 `ComputedRef` 却标普通值；`setSelected` 的 `rows?: []` 不允许真实行数组；内核强转用门面 `ProTableProps`（多 8 prop、丢 12 emits） | `interface.ts:1024-1053`、`Table.tsx:286,332-347,359`、`useProTableCore.ts:420-426`、`ProTableCore.vue:59` | TS 类型无法保护调用方；修正签名与 `ComputedRef` 标注，内核断言改回 `baseTableProps` 语义 |
| P0-6 | **ProSpinner `class` prop 失效**：声明 `class?: string` 但 root `:class` 不使用，且声明后不再落入 `$attrs` 自动继承 | `spinner/src/spinner.vue:14,72-80` | 传 `class` 静默无效；改用 `useAttrs()` 合并，删除该 prop |
| P0-7 | **ProButton 死 emit 冲突**：`onClick` 在 `BUTTON_OMIT_KEYS` 且未调用；`onConfirm`/`onCancel`/`onMenuClick` 与同名 emit 并存但只调 `props.onXxx`，`emit(...)` 永不执行 | `Button.tsx:117,119-123,142,155,238` | `@confirm`/`@menu-click` 无效；统一为 prop 回调或 emit |

### P1：受控协议与一致性缺陷（可预测性差）

1. **受控状态矩阵与实现多处不符**（`docs/guide/advanced/table-controlled-state.md:19-42`）：
   - `selectedRowKeys`：`useProTableSelection.ts:90-99` 的 `preserveSelectedRowKeys: true` 排在 `...props.rowSelection` 之前，用户可覆盖强制约束；顶层 `selectedRowKeys` 与 `rowSelection.selectedRowKeys` 两套受控键并存。
   - `expandedRowKeys`：受控时 `useTableInteractions.ts:201` 仍写内部 `defaultExpandedRowKeys.value`；`useProTableCore.ts:227-230` 随数据刷新重新全展开。
   - `showAlert`：`alwaysShowAlert` 实为禁用开关（`Table.tsx:402`），受控 `showAlert` 又由 `useProTableSelection.ts:126-129` 主动改写。
   - `pagination`：`useFetchData.ts:175` 与 `usePagination.ts:72` 两套合并状态机，`pagination.onChange` 两个调用入口。
   - `dataSource`：`onUpdate:dataSource` 走内核 emit、`onDataChange` 走门面 props，`useFetchData.ts:153-157` 的 `onChange` 被注释。
2. **Form 5 个布局的 submitter 语义 4 套**：`FormSubmitter`（BaseForm）、Drawer/Modal 强制 `teleport: footerRef` + 覆盖 `resetButtonProps`、QueryFilter 追加折叠按钮、StepsForm 自建三个 `ProButton` 且**忽略 `submitter.render` 与 `submitter` 插槽**（`StepsForm.tsx:149-199,257-265`、`docs/component/steps-form.md:76`）。`ProModalForm` 还静默吞掉 `extra` 插槽（`ModalForm.tsx:88,103`，Drawer 则保留）。
3. **事件命名三轨并存**：camelCase `onXxx` props（主流）、kebab `menu-click`（`Button.tsx:123`）、文档 kebab `values-change`/`open-change`/`current-change` 与实现不符；`fullScreen`（事件）vs `fullscreen`（prop/ref）大小写分叉；内部处理函数 `handleXxx` 与 `onXxx` 混用。
4. **全局合并规则 `??` vs `||`**：`ProPage` 8 个字段用 `||`（`page.vue:48-51,55,61,67,90-97,136`），实例 `false`/`0`/`''` 会被全局覆盖；其余组件用 `??`。`page.vue:162` 的 `:style="[page?.pageStyle, pageStyle]"` 未解包 `ComputedRef`，全局 `pageStyle` 失效。
5. **layout 默认值声明与运行时脱节**：`props.ts:21-24` 声明 `layout: 'horizontal'`，`BaseForm.tsx:117` 强制 `'vertical'`；`DrawerForm.tsx:84` 硬编码 `'vertical'`，与 `ModalForm.tsx:82` 不同。`ProLayout` 的 JSDoc `@default` 与运行时默认值至少 10 处冲突，`ThemeModeType` 含 `'auto'` 但未解析（`layout-header.vue:72`）。
6. **`getContainer` / `prefixCls` 边界**：`ProModal`/`ProDrawer` 默认 `() => document.body` 已统一，但把 antd 允许的 `string|false|HTMLElement` 收窄；13 个轻组件无一声明 `props.prefixCls`，唯独 `ProTable` 可实例级覆盖（`Table.tsx:64`）；改 `ProConfigProvider.proPrefixCls` 后 class 变化但 CSS/CSS 变量写死 `pro`（`useCssVariables.ts:90-125`、`var.less:2`），即命名空间配置实效性不足。
7. **浮层关闭事件分叉 + 二次 `update:open`**：`ProModal` 发 `cancel`、`ProDrawer` 发 `close`；两者 `v-bind` 透传 `onUpdate:open` 给 antd，antd 关闭时自身也发 `update:open`，与 `defineModel` 的 `open.value = false` 叠加。

### P2：类型设计、透传边界与副作用

1. **内部类型泄漏与导出命名不一致**：`interface.ts` ~100 个导出混有 `@internal SorterResult`、`FinallyColumnType`、`RowsRefsItem`、`FilterKey = any[] | null`；`config-provider/src/typing.ts:12-22` 反向依赖 9 个 table 内部类型；同名双份导出（`TablePaginationConfig`/`ProTablePaginationConfig` 等 5 组），`ColumnStateType` 前缀却是 `ProColumnStateType`；`ColumnsState`、`Scroll`、`ChangeEvent` 被公开 API 引用却未导出。**建议**：拆分 `internal-types.ts`，公开入口只保留稳定契约，统一 `ProXxx` 前缀并补齐引用类型的导出。
2. **类型约束失效与 `any` 泛滥**：`ValueStatus = 'success'|...|string|undefined`（`interface.ts:42`）因并入 `string` 退化为 `string`；`customRender` 返回 `any | RenderedCell`（`:961`）等于 `any`；`filterIcon` 类型/运行时/文档三方不一致（`:937` vs `FilterDropdown.vue:252-255`）；form `src` 下 42 个文件含 `any`、`type.ts` 单文件 29 处；`registerField.ts:12` 的 `fieldComponent: any` 无契约约束。
3. **透传覆盖策略分裂**：`FormItem.tsx:237-239` 用 `fieldPropsMap` 白名单先丢弃 `style`/`class`，`fieldPropsMap` 对 `editableTable` 与自定义字段又改为全透传；5 个 `Field*` 在 `{...attrs}` 之后硬编码 `style={{ minWidth }}` 覆盖用户样式；`FormItem.tsx:382` 的 `onPressEnter` 覆盖用户传入的处理器；`ProModal`/`ProDrawer` 自定义 props（`description`/`showFullscreen` 等）未 omit 即 `v-bind` 到 antd，同时 omit 了原生 `onClose`/`onCancel` 并硬编码 `:closable="false"`，破坏 antd 透传。
4. **注册机制为全局可变单例**：`registerField` 不可覆盖/不可注销、重名静默忽略、`ProFieldType` 封闭枚举导致文档示例 `fieldType:'custom-field'` 不传泛型时通不过 TS；`setEditableTableComponent` 只导出 setter、未加载 table 时 `FieldEditableTable` 静默不渲染。
5. **失效枚举与静默回退**：`ProFieldType.DIVIDER` 无渲染实现，配置后静默回退 `text`；未知 `fieldType` 静默回退 `text`，无告警。
6. **隐式全局副作用**：`ConfigProvider` 顶层 `dayjs.locale(moduleNamespace)`、`ConfigProvider.config({prefixCls})`、`documentElement.classList`、`__pro-styles__` 注入；`Button.accessCodes` 与 `Page.accessCodes` 未命中即 `return null` 静默隐藏；`QueryFilter.tsx:114` 模块求值读 `document.body.clientWidth`；`BaseForm.tsx:45` 模块级自增计数器作默认 `formKey`；`ProCropper` 原地改 `props.cropperProps` 且无 `destroy()`；`ProLoading`/`ProSpinner` 的 `minLoadingTime` 实为延迟显示且 timer 未清理。
7. **expose 命令式能力缺失**：`ProModal`/`ProDrawer` 无任何 `open()/close()/fullScreen()` 方法，无法在不改 v-model 下命令式控制；与 `ProTable`/`ProForm` 的丰富 expose 形成反差。

---

## 五、业界对标

| 维度 | Ant Design Vue 4 | Naive UI | Element Plus | 本库现状与差距 |
|---|---|---|---|---|
| 事件通道 | emit 为主，类型化 `defineEmits` | emit + `on-update:*` 严格成对 | emit + props 回调，有明确迁移表 | prop 回调与 emit 双轨并存，存在空声明 |
| 受控协议 | 显式 `v-model:open` / `visible` 迁移 | `v-model` 与 `default-*` 显式区分 | `v-model` 与 `model-value` 单一来源 | 8 组 `onUpdate:*` + 5 个 `default*` + 7 个 `onXxxChange`，矩阵与实现多处不符 |
| 类型严谨度 | 完整 Props/Instance 导出 | 泛型列/表单类型体验最佳 | 独立 `element-plus/global` 类型入口 | 内部类型混出、`any` 多、签名失配 |
| 全局配置 | `ConfigProvider` 单一 `??` 合并 | 主题/语言分离 | `ConfigProvider` + 全局 `config` | 规则已统一到 `??`，但 `ProPage` 例外、命名空间实效性不足 |
| 按需 API | ESM + Resolver | 直接 ESM | `unplugin-vue-components` + `sideEffects` | 已对齐 Element Plus 模式 |
| 高级表格 | 依赖社区（Soybean） | 内置 DataTable | 内置 Table | `ProTable` 内置查询/编辑/虚拟化，但 117 props 表面积大于 antd ~50 / Naive ~70 |

---

## 六、2.0 全量修复落地记录

> 2.0 未发布，故不区分「2.0 修 / 3.0 修」；以下逐项均已落地并纳入契约测试（`packages/components/__tests__/api-contract-2.0.test.ts`）与迁移说明。

### P0 契约正确性（全部已修）

| 项 | 落地修复 |
|---|---|
| P0-1 | `icon.vue` 补 `defineOptions({ name: 'ProIcon' })`，并改用 `usePrefixCls('icon')` |
| P0-2 | `Table.tsx` 补 `emits: ['keydown', 'data-change']`，`onDataChange` 同时回调门面与 `emit('data-change')` |
| P0-3 | `ProTableCore.vue` 移除 `update:pagination` / `update:selectedRowKeys` / `update:filters` / `update:sorters` / `resizeColumn` 空声明；`Table.tsx` 的 `INTERNAL_TABLE_OMIT_KEYS` 补齐 `showAlert` 系列；`useProTableSelection` 消费全部渲染所需状态 |
| P0-4 | 接通 `FormList` / `FormListContainer` 的 `after-add` / `after-remove` emit；删除 `FormListItem`、`FieldDigitRange`、`FieldCheckbox`、`QueryFilter.onCollapse/onResize`、`Button.onClick`、`Table.dropdownPrefixCls/virtualMaxCount` 死声明；`hasContextmenuPopup` 保留（内核 `Body.vue` 实际消费且由 `contextmenuPopup` 插槽自动开启） |
| P0-5 | `TableExposeType.scrollTo` 支持 `Position \| number` + 非法入参保护；`formAction`、`setSelected(keys, rows?)`、`scrollLeft/Top/bodyRef` 签名与实现对齐；`ProTableCore` 断言去 `[key:string]:any` 兜底；后续进一步把语义不匹配的 `setSelected` 改为覆盖式 `setSelectedRowKeys`，并把 `select-row-by-click` 收敛进 `rowSelection.selectRowByClick` |
| P0-6 | `Spinner` 删除 `class` prop，改用 `useAttrs()` 合并 `class` 与其余 attrs |
| P0-7 | `Button` 删除 `onClick`/`onConfirm`/`onCancel`/`onMenuClick` prop 并改用统一 emit（`menu-click` 归一为 `menuClick`） |

### P1 受控协议与一致性（全部已修或明确对齐）

1. 受控状态矩阵：`selectedRowKeys` 强制项移至展开之后；`expandedRowKeys` 受控时不再改写内部默认态；`showAlert` / `alwaysShowAlert` 语义在矩阵与文档中如实对齐（`alwaysShowAlert` 为启用开关而非默认键）。
2. 浮层一致性：`ProModal` / `ProDrawer` 统一 `close` / `fullScreen` emit（`@cancel` 保留兼容别名），`modalProps` / `drawerProps` omit 自定义 props 与 `onUpdate:open` 避免二次触发与 antd 泄漏；`useAttrs()` 合并恢复 `class` 透传；`description` / `extra` 插槽条件放宽；两者统一 `defineExpose({ open, close, toggleFullscreen })`；`ModalForm` 补 `extra` 插槽透传；`StepsForm` 支持 `submitter.render` 与 `#submitter` 插槽。
3. 事件命名：`fullScreen` camelCase emit 与 `@full-screen` / `:onFullScreen` 全兼容；模板 kebab `@values-change` / `@current-change` 与 `onXxx` prop 本就等价，文档注明统一口径。
4. 全局合并：`ProPage` 8 个字段 `||` → `??`，`mergePageStyle` 显式合并全局 `pageStyle`；`ProLayout` JSDoc `@default` 与运行时/文档逐一同步，`ThemeModeType.auto` 按 `usePreferredDark()` 解析。
5. `Form` 默认 `layout` 统一 `'vertical'`；`DrawerForm` 尊重实例 `layout`。
6. `getContainer` 默认 `() => document.body` 保持；`proPrefixCls` 的 Less 源码构建前提在 `docs/guide/advanced/namespace.md` 明确标注。

### P2 类型、透传边界与副作用（全部已修或明确标注）

1. `interface.ts` 中 `SorterResult` / `FinallyColumnType` / `RowsRefsItem` / `FilterKey` 标注 `@internal` 且不从包入口导出；`table/index.ts` 补齐 `ProTableChangeEvent` / `ProTableScroll` / `ProTableValueStatus` / `ProColumnsState` / `ProColumnsStateType` 别名；`config-provider/src/typing.ts` 的 9 个 table 类型引用为稳定公开契约。
2. `ValueStatus` 使用 `(string & {})` 保留内置字面量提示；`customRender` 返回 `VNodeChild | RenderedCell`；`filterIcon` 参数与 `FilterDropdown.vue` 一致；`registerField(customFieldType, component: Component)` 有类型契约。
3. `FormItem` 白名单透传补 `style` / `class`，5 个 `Field*` 合并而非覆盖用户 `style`，`onPressEnter` 链式调用字段级与表单级处理器。
4. `registerField` 改为覆盖注册并新增 `unregisterField` / `getEditableTableComponent`；`ProFormItemType.fieldType` 开放自定义字符串；未知 `fieldType` 在开发态告警并回退 `text`。
5. `ProFieldType.DIVIDER` 在 `FormItems.tsx` 渲染为 `Divider`。
6. `ConfigProvider` 修正 `dayjs.locale(value.default?.name ?? 'zh-cn')`；`ProCropper` 浅拷贝 `cropperProps` 并 `destroy()`；`ProLoading` / `ProSpinner` 卸载清理 timer；`QueryFilter` 不在模块求值时读取 DOM；`BaseForm` 默认 `formKey` 改用 `useId()`。
7. `ProModal` / `ProDrawer` 补齐命令式 expose。

### 保留的设计取舍

- `ProTable` 117 props 表面积：这是「查询表单 + 编辑 + 虚拟化 + 工具栏」一体化定位的代价，继续瘦身会牺牲开箱能力；以「按场景分组的文档 + 受控状态矩阵」降低认知成本。
- `getContainer` 默认函数、浮层 `open` 命名、预编译 CSS 固定 `pro` 前缀：与 antd 4 方向一致或由 Less 构建保证，保持。

---

## 七、审查方法与证据索引

- 组件级逐文件核对：`packages/components/{table,form,<13 轻组件>}/src/**`
- 全局契约：`packages/pro-design-vue/{component,make-installer,defaults,index,resolver}.ts`、`typings/global.d.ts`
- 文档一致性：`docs/guide/advanced/table-controlled-state.md`、`docs/component/*.md`、`docs/examples/**`
- 实测门禁基线：`typecheck` 3/3、`lint` 0 告警、`test:unit` 573/573（含新增 API 契约基线 9 项）、`test:perf` 21/21、`test:e2e` 4/4、`changeset status` major、`audit --registry=https://registry.npmjs.org --audit-level=critical` 0

> 说明：本报告聚焦 API 设计的合理性与契约正确性；性能优化与架构拆分见 `docs/design/table-architecture-2.0.md`。按项目约定，若据此修改组件文档/示例，需同步 `.codebuddy/skills/pro-design-components` 与 `.agents/skills/pro-design-components` 两处。

---

## 八、2.0 发布前回归测试与修复记录（2026-12-30）

### 8.1 门禁基线

| 检查 | 结果 |
|---|---|
| `pnpm typecheck` | 3/3 通过（web / play / node） |
| `pnpm lint` | 0 error / 0 warning |
| `pnpm test:unit` | 651/651 通过 |
| `pnpm test:perf` | 27/27 通过 |
| `pnpm test:e2e` | 6/6 通过（含悬浮滚动条与固定列对齐、全屏态文档滚动锁定） |
| `pnpm changeset status` | `pro-design-vue` major |
| `pnpm audit --registry=https://registry.npmjs.org --audit-level=critical` | 0 critical（65 low/moderate/high 为依赖基线，见 `docs/security/dependency-alert-baseline.md`） |
| `pnpm -C play build-only` | 通过 |

### 8.2 本轮修复的 API 契约问题（避免发布后变更 API）

| 级别 | 问题 | 修复 |
|---|---|---|
| P1 | `ProPage` `heightOffset` 解构默认值 `= 0` 导致全局 `page.heightOffset` 失效（对第六节 P1-4 的回归） | 移除解构默认值，默认落到表达式末尾 `?? 0` |
| P1 | `ProPage` 布尔 prop `autoContentHeight` 缺省被 Vue 转为 `false`，全局 `page.autoContentHeight` 永不可达 | 解构默认值 `autoContentHeight = undefined`（保留 Vue 3.5 响应式 props 解构，避免 `withDefaults` 禁用响应式解构） |
| P1 | 树懒加载失败回滚只发 `update:expandedRowKeys` / `expandedRowsChange`，`@expand` 不配对 | `onLoadFailed` 补发 `expand(false, record)`，并补契约断言 |
| P1 | `loadData` 与 antd `Tree.loadData` 同名但契约不同；返回 `undefined` 被静默转成 `[]` 永久标记叶子 | 开发态告警；`undefined` 视为加载失败（触发 `onLoadError` + 回滚展开态），非数组告警并按空数组处理 |
| P2 | `ProModalForm` / `ProDrawerForm` 的 `v-model:open` 在 `ref()` 初值 `undefined` 下不回写 | 无条件 `emit('update:open')`，非受控态仍更新内部 `_open` |
| P2 | `ProModal` 覆盖用户 `style`、`class` 仅兼容字符串；`ProDrawer` `class` 数组/对象退化为 `[object Object]` | `normalizeClass` + `style` 数组合并 |
| P2 | `RenderExpandIconProps` / `RenderExpandIcon` / `TriggerEventHandler` 未从包入口导出 | 补入 `table/index.ts` 类型导出 |
| P2 | `ProLayoutProps` 漏 3 个 `defineModel` 属性声明；受控状态矩阵 `Sorters` 漏 `null` | 补齐类型声明与文档 |
| P1 | `ProQueryFilter` 继承 `antFormProps` 的 `layout: 'vertical'` 默认值，导致 `BREAKPOINTS.vertical` 恒命中、按宽度响应式默认布局从未生效（第二节点 5 的回归） | `queryFilterProps()` 覆写 `layout` 默认 `'horizontal'`；`getSpanConfig` 仅 `layout === 'vertical'` 走强制上下表；移除示例中冗余的 `layout: 'horizontal'` |
| P1 | `ProConfigProvider` 的 `form` 不支持 `layout` 全局配置；且 `antFormProps` / `queryFilterProps` 的 `layout` 默认值阻塞全局回退 | `form` 增补 `layout?: FormProps['layout']`，两处 `layout` 默认值改为 `undefined`，`BaseForm` / `QueryFilter` 按「实例 > 全局 > 默认」回退 |
| P1 | 查询表单需要独立于 `ProForm` 的全局布局配置 | `ProConfigProvider` 增补 `queryFilter?: { layout?: FormProps['layout'] }`，经 context 下发；`QueryFilter` 按「实例 > `queryFilter.layout` > `form.layout` > 响应式默认」回退，不透传 Pro 独有字段给 antd ConfigProvider |

新增回归测试：`api-contract-2.0.test.ts` +6 项（全局 `heightOffset`、浮层表单 `v-model:open`、class/style 合并、查询表单默认横向与宽度响应式、全局 `form.layout` 与实例优先、全局 `queryFilter.layout` 优先级与隔离性），`tree-lazy-load.test.ts` +1 项（`loadData` 返回 `undefined`）+ 失败回滚 `@expand` 成对断言。文档与两处 skill 已同步。

### 8.3 本轮修复的性能热路径

| 级别 | 问题 | 修复 |
|---|---|---|
| P0 | 悬浮滚动条 `XScroll`/`YScroll` 每次滚动无条件写 `thumbStyle` 触发重渲染与重复 class 写入 | 几何未变化跳过样式赋值；仅在进入滚动态时写 class |
| P1 | `config-provider` 主题切换 `disable-transitions` 在 View Transition 失败/卸载时可能永久残留，rAF 未取消 | `try/finally` + `finished.catch` + `onBeforeUnmount` 清理 |
| P1 | `counter` 每次 `start/reset` 新建 `useTransition` 且旧 watcher 不停 | `effectScope` 管理，重启前停止旧作用域，随组件卸载自动停止 |
| P1 | `ProModal` 关闭态仍常驻 `document.body` `ResizeObserver` | `useResizeObserver` 目标改为 `computed(() => openModel.value ? document.body : null)` |
| P1 | `remoteQuery` 每次请求全量 `JSON.stringify` 5 个查询源 | `watchRequestKeyChange` 改为按源独立 watch，仅序列化实际变化的源 |
| P1 | 树懒加载 `v-model:dataSource` 回流触发第二次全量 `triggerRef` | `emitDataSourceChange` 增补 `skipSelfTrigger` 标记，区分自写回与编辑原地更新 |
| P2 | `layout.vue` 滚动监听、`useProTableHeight.ts` window resize 未节流 | `useScroll` 16ms 节流；resize 100ms 节流并在卸载时清理 timer |
| P2 | `Summary/Declarative.tsx` 对畸形 `rows`/`cells` 缺少校验 | 校验数组类型并开发态告警，畸形配置降级为空而不抛错 |

### 8.4 遗留风险收敛结论（2.0 发布前全部处理）

1. **Form 大表单输入 O(n)**：经 `form-core.perf.test.ts` 新增护栏验证，静态项与动态函数 props 均只追踪其实际读取的字段（Vue 精准依赖 + `createFieldModelValue`），改一个字段与总字段数无关；无需破坏 `runFunction(fn, formData)` 的 API 签名。
2. **树懒加载 O(N) 重建**：`writeChildrenByIndexs` 已结构共享，50k 根节点写回实测 ~0.23ms；本轮消除 `v-model:dataSource` 回流导致的第二次全量 `triggerRef`；新增 `perf-guard.perf.test.ts` 量化护栏。单次展开仍会触发一次下游全量索引重建（属可接受的线性成本，无数量级退化）。
3. **`requestKey` 全量序列化**：已按源独立序列化，并由护栏断言大 `params` 未变时仅序列化变化源。
4. **未节流监听**：已加节流并在卸载时清理，不影响 RO 宽度即时响应。
5. **性能护栏缺口**：新增 `perf-guard.perf.test.ts`（树懒加载写回、requestKey 按源序列化、thumb 几何幂等）+ `form-core.perf.test.ts` 动态函数依赖收窄基准，覆盖此前未测的新特性热路径。
6. **健壮性**：`Summary/Declarative.tsx` 已补齐校验与告警（`TEST_REPORT.md` #2 关闭）。
