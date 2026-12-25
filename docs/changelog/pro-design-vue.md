---
outline: deep
---

# 更新日志

`pro-design-vue` 严格遵循 Semantic Versioning 2.0.0 语义化版本规范。

#### 发布周期

- 修订版本号：每周末会进行日常 bugfix 更新。（如果有紧急的 bugfix，则任何时候都可发布）
- 次版本号：每月发布一个带有新特性的向下兼容的版本。
- 主版本号：含有破坏性更新和新特性，不在发布周期内。

### 2.0.0

`2026-12-25`

- 💥 破坏性变更：移除 1.x 排序、吸顶、汇总与表单的废弃兼容 API，完整迁移步骤见 [从 1.x 迁移到 2.0](/guide/advanced/migration-v2)。
- ✨ ProTable 统一 `sorters` / `defaultSorters` / `v-model:sorters` / `onSortersChange`，排序方向归一为 `'asc' | 'desc' | null`。
- ✨ 统一 `sticky` 为 `boolean | TableStickyConfig`：`false` 全关、`true`/不设置全开，布尔与对象严格等价；仅保留 `offsetTop` / `offsetBottom` 两个基准偏移与 `header` / `summary` / `pagination` / `scrollbar` 四层开关，移除 `container`、`topSummary`、`bottomSummary`、`pagination.offset` 与 JS 视口测量降级。总结栏位置由 `summaryPosition` 决定、是否吸附由 `sticky.summary` 决定。
- ✨ ConfigProvider 与实例配置合并统一为「实例显式值 > 全局 > 默认值」，`sticky: false` 全局配置生效；新增 [ProTable 受控状态矩阵](/guide/advanced/table-controlled-state)。
- ✨ 重构 ProTable 内核：拆分 `Table.tsx` / `ProTableCore.vue` 为域 composable 与域 Context，解除 form ↔ table 运行时循环依赖，消除 `any` 类型逃逸兜底。
- 🐞 修复 `useSorter` 树排序硬编码 `'children'`、`useRowSelection` 逐行响应式写入、`useCellProps` 缓存死分支、拖拽定时器与防抖卸载未清理。
- ⚡ 数据源默认浅拷贝数组替代全表 `cloneDeep`；过滤状态比较剔除 column 对象引用。
- 🔒 通过 overrides 清零 2 个 critical 安全告警；发布包补齐 `files` 与 `sideEffects`，CI 增加 perf / changeset / audit / publint 门禁。
- 💥 API 契约全量修复：`ProIcon` 全局注册名、`ProButton` emit 通道、`ProModal`/`ProDrawer` 统一 `close` / `fullScreen` 与命令式 expose、删除 14 处死 emits/死 prop、注册 `v-resize`/`v-cellResize` 指令；详见 [迁移指南](/guide/advanced/migration-v2)。
- 💥 选中 API 明确化：实例 `setSelected` 改为覆盖式 `setSelectedRowKeys`；`select-row-by-click` 收敛为 `rowSelection.selectRowByClick`（默认不开启，ConfigProvider 全局默认兜底）。
- ✨ Form 字段机制完善：`registerField` 支持覆盖与 `unregisterField`、未知 `fieldType` 开发态告警、`ProFieldType.DIVIDER` 渲染、`ProStepsForm` 支持 `submitter.render` / `#submitter` 插槽、`FieldSwitch` 只读文案与 `onPressEnter` 链式调用。
- 🐞 修复 `ProPage` `??` 合并与全局 `pageStyle`、`ProLayout` `auto` 主题与 JSDoc 默认值、`ConfigProvider` `dayjs.locale`、浮层自定义 props 泄漏与 `extra` 插槽吞没、`ProCropper`/`ProLoading`/`ProSpinner` 生命周期清理与 `Table.scrollTo` 非法入参崩溃。

### 1.5.5

`2025-10-15`

- 🐞 修复图片裁剪加载更新问题

### 1.5.3

`2025-10-10`

- ✨ 更新主题系统

### 1.5.2

`2025-10-08`

- ✨ 更新 Button、Table、Form 组件

### 1.5.1

`2025-10-06`

- ✨ 更新 Button 组件

### 1.5.0

`2025-10-01`

- ✨ Table 新增序号列支持

### 1.4.13

`2025-09-28`

- 🔧 移除 console 日志

### 1.4.12

`2025-09-26`

- ✨ 更新 Button、Page 组件

### 1.4.11

`2025-09-24`

- ✨ 更新 Form 上传列表字段

### 1.4.10

`2025-09-22`

- ✨ 更新 v-resize 指令

### 1.4.9

`2025-09-20`

- ✨ 更新 Table 高度自适应

### 1.4.8

`2025-09-18`

- ✨ 更新主题样式

### 1.4.7

`2025-09-16`

- ✨ 更新 Page 和 Table 组件

### 1.4.6

`2025-09-14`

- ✨ 更新 Page 内容区高度

### 1.4.5

`2025-09-12`

- ✨ 更新 Table 和 Page 组件

### 1.4.3

`2025-09-10`

- ✨ 更新 Page 组件

### 1.4.2

`2025-09-08`

- ✨ 组件功能更新

### 1.4.1

`2025-09-06`

- 🐞 修复已知问题

### 1.4.0

`2025-09-04`

- ✨ 新增 ProCropper、ProIcon、ProSpinner 等组件
- ✨ 完善组件功能和文档

### 1.3.x

`2025-08-01 ~ 2025-09-01`

- ✨ 持续迭代更新，新增多个组件
- 🐞 修复大量 bug
- 📝 完善文档和示例

### 1.0.0

`2025-07-15`

- 🎉 正式发布 Pro Design Vue 1.0.0
- ✨ 提供 ProTable、ProForm、ProLayout、ProPage 等核心组件
- ✨ 支持 ProModalForm、ProDrawerForm、ProQueryFilter、ProStepsForm 等多种表单布局
- ✨ 支持暗黑模式、主题定制、国际化
- ✨ 支持 ProButton、ProClipboard、ProCounter、ProDrawer、ProModal、ProLoading 等通用组件
- 📝 完整的文档和示例
