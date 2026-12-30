## ProForm - 只读模式

表单「只读模式」主题的 API 速查。权威示例与完整说明见根目录 `docs/component/form-readonly.md`。

设置表单级 `readonly` 后所有表单项切换为只读展示，表单项也可单独配置 `readonly`（支持函数）。`readonlyProps` 控制只读展示：`emptyText` 空值占位、`ellipsis` 超长省略、`tooltip` 悬浮提示、`copy` 复制按钮、`autoLine` 自动换行、`theme` 主题。

## 展示约定

- **颜色**：只读态 label 使用辅助色（`--pro-muted-foreground`），值使用主前景色（`--pro-foreground`），突出值本身；暗黑主题下同样保持 label 浅于值。
- **复制与提示**：`copy` 与 `tooltip` 的悬浮锚点收敛到「文本 + 图标」内容节点，悬浮提示出现在文本和图标正上方；值为空（显示 `emptyText`）时不渲染复制图标。
- **空值占位**：无值时显示 `emptyText`（默认 `-`），不触发复制与省略提示。

## 相关 API

### ProForm Props

| 参数           | 说明                                           | 类型                                                                                                                                            | 默认值                               |
| -------------- | ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| readonly       | 设置全部表单项只读，表单项单独配置优先级更高   | `boolean`                                                                                                                                       | `false`                              |
| readonly-props | 全部只读表单项的配置，与表单项单独配置合并处理 | `{ theme?: Theme; customUi?: boolean; tooltip?: boolean \| string; copy?: boolean; emptyText?: string; ellipsis?: boolean; autoLine?: boolean}` | `{ emptyText: '-', ellipsis: true }` |

### ProFormItemType 只读相关

| 参数          | 说明         | 类型                                                                                                                                            | 默认值                               |
| ------------- | ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| readonly      | 是否只读状态 | `((formData: T, rowData?: Entity) => boolean) \| boolean`                                                                                       | `false`                              |
| readonlyProps | 只读状态配置 | `{ theme?: Theme; customUi?: boolean; tooltip?: boolean \| string; copy?: boolean; emptyText?: string; ellipsis?: boolean; autoLine?: boolean}` | `{ emptyText: '-', ellipsis: true }` |
