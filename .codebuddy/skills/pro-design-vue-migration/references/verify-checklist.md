# 2.0 升级验证清单

- [ ] `rg` 扫描全部规则零命中（或命中均已人工确认非 Pro Design Vue API）。
- [ ] `vue-tsc --noEmit` / `tsc --noEmit` 通过。
- [ ] 项目单测与构建通过（`pnpm test` / `pnpm build`）。
- [ ] ProTable：受控 `sorters` / `filters` 点击与外部更新、初始化 `onChange`（`extra.action === 'init'`）、`remote-query` 服务端/本地模式切换、分页与选中（覆盖式 `setSelectedRowKeys`）。
- [ ] ProTable：吸顶四层（header / summary / pagination / scrollbar）与 `summaryPosition` 顶部/底部汇总。
- [ ] 过滤日期值：确认需要字符串（默认）还是数字（`dateFormatter: 'number'`）或原值（`dateFormatter: false`）。
- [ ] ProForm：`registerField` / `unregisterField`、`editableTable` 按需引入时是否引入 `ProTable`、`FieldSwitch` 只读文案。
- [ ] 浮层：`ProModal` / `ProDrawer` 的 `@close`、`@full-screen` 与 `open()` / `close()` / `toggleFullscreen()`。
- [ ] 全局注册：`<ProIcon>`、`v-resize`、`v-cellResize`。
