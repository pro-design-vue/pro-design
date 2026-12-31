# pro-design-vue

## 2.0.0

- 💥 破坏性变更：移除 1.x 排序、过滤、吸顶、汇总与表单的废弃兼容 API，完整迁移步骤见 [从 1.x 迁移到 2.0](https://pro-design.shene.org.cn/guide/advanced/migration-v2)。
- ✨ ProTable 统一 `sorters` / `defaultSorters` / `v-model:sorters` / `onSortersChange`，排序方向归一为 `'asc' | 'desc' | null`；统一过滤 API 为 `column.filter` / `onFiltersChange(filters, filterStates, changed)` / `ProTableFilters`。
- ✨ 统一 `sticky` 为 `boolean | TableStickyConfig`、`remote-query` 显式控制查询模式、ConfigProvider 与实例配置合并统一为「实例显式值 > 全局 > 默认值」。
- ✨ 重构 ProTable 内核：拆分域 composable 与域 Context，解除 form ↔ table 运行时循环依赖。
- 💥 API 契约全量修复：`ProIcon` 全局注册名、`ProButton` emit 通道、`ProModal`/`ProDrawer` 统一 `close` / `fullScreen` 与命令式 expose、删除死 emits/死 prop、注册 `v-resize`/`v-cellResize` 指令；`setSelected` 改为覆盖式 `setSelectedRowKeys`。
- ✨ 新增 AI 升级辅助 skill `pro-design-vue-migration` 与 1.x（1.6.1）在线文档归档 `/v1/`。
- 🔒 通过 overrides 清零 2 个 critical 安全告警；恢复组件级样式构建，CI 增加 perf / changeset / audit / publint 门禁。

## 1.6.0

### Minor Changes

- 51d1d9e: feat: add editable table APIs and improve global config documentation
