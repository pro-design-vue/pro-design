## ProTable - 列宽、拖拽与列状态

表格「列宽、拖拽与列状态」主题的 API 速查。权威示例与完整说明见根目录 `docs/component/table-column-drag.md`。

覆盖列宽拖拽、文本换行、行/列拖拽排序，以及列宽/顺序/显隐的持久化缓存。

## 列宽拖拽与文本换行

设置 `column-resizable` 后，所有配置了 `width` 的叶子列都可以拖拽调整宽度；也可只在某列设置 `resizable`。配合列的 `minWidth` / `maxWidth` 限制拖拽范围，未设置 `width` 的列参与剩余宽度分配。

- **未设置 `width` 的叶子列是自动列**：按容器宽度计算，吸收其余固定列之外的全部剩余空间；多个自动列时平均分配，最后一列拿取整余量。
- **显式设置 `width` 的列保持固定宽度**：不参与剩余宽度分配。
- **所有列都固定宽度时**：宽度之和小于容器宽度会留白，不会自动分摊；建议至少让一列不设 `width`。

```ts
const columns = [
  { title: 'ID', dataIndex: 'id', width: 80 },
  { title: '名称', dataIndex: 'name', minWidth: 120 }, // 自动列
  { title: '状态', dataIndex: 'status', width: 100 },
]
```

拖拽结束触发 `resize-column` 事件，返回 `false` 可阻止内部自动写回宽度。列顺序、列宽变化通过 `update:columns` 抛出，支持 `v-model:columns`。

设置 `wrap-text` 让单元格文本换行显示，列的 `wrapText` 优先级更高；开启换行后该列 `ellipsis` 省略不再生效。

## 拖拽排序

支持拖拽表头调整列顺序、拖拽行调整数据顺序。

- 列属性 `resizable = true` 使列可拖拽改变宽度，`minWidth` / `maxWidth` 限制范围。
- 列属性 `rowDrag = true` 为该列添加拖拽图标；也可传返回 boolean 的函数自定义哪些行允许拖拽。
- 表格属性 `column-drag = true` 启用全列拖拽（选择、展开除外）；列属性 `drag = true` 单独控制某列能否拖拽。
- `rowDragGhost` / `columnDragGhost` 插槽自定义拖拽提示内容。
- `rowDragEnd` / `columnDragEnd` 事件返回 `promise` 可做二次确认是否移动到目标位置。
- 行拖拽排序后组件内部会修改数据源；如需同步到外部数据源，请使用 `v-model:dataSource` 或监听 `@update:data-source`。

::: tip
表头分组仅支持叶子节点拖拽修改列宽，一级节点拖拽排序。刷新或重新获取数据后拖拽状态会重置，除非开启 `columns-state` 缓存。
:::

### 树形拖拽排序

对于带 `children` 的树形数据，同样支持行拖拽排序：既支持同层级子节点间排序，也支持拖到其它节点的子节点中，组件内部维护嵌套数据位置。

## 列状态保持

配置 `columns-state` 缓存列宽、顺序、显隐等用户设置，`persistenceType` 支持 `localStorage` 和 `sessionStorage`（`配置项`（详见 `docs/component/table.md#columnsstate`））。列顺序持久化需开启 `columnDrag`，列宽持久化需开启 `columnResizable` 或列级 `resizable`。

## 相关 API

### 表格属性

| 名称             | 说明                                                                                                | 类型                  | 默认值  |
| ---------------- | --------------------------------------------------------------------------------------------------- | --------------------- | ------- |
| column-drag      | 列表头是否允许拖拽                                                                                  | `boolean`             | -       |
| column-resizable | 是否允许拖拽调整列宽，列的 `resizable` 优先级更高                                                   | `boolean`             | -       |
| columns-state    | 列状态配置，缓存列宽、顺序、显隐等用户设置，`配置项`（详见 `docs/component/table.md#columnsstate`） | `ProColumnsStateType` | -       |
| wrap-text        | 表格文本是否换行，列的 `wrapText` 优先级更高                                                        | `boolean`             | `false` |

### 事件

| 名称           | 说明                                                         | 类型                                                                                                               |
| -------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| resizeColumn   | 拖动列时触发，返回 `false` 阻止内部自动更改宽度              | `(width, column, action: 'start' \| 'move' \| 'end') => boolean \| void`                                           |
| rowDragEnd     | 拖拽行结束时触发                                             | `(opt: `DragRowEventInfo`（详见 `docs/component/table.md#dragroweventinfo`）) => boolean \| Promise \| void`       |
| columnDragEnd  | 拖拽列结束时触发                                             | `(opt: `DragColumnEventInfo`（详见 `docs/component/table.md#dragcolumneventinfo`）) => boolean \| Promise \| void` |
| update:columns | 列宽拖拽、列顺序拖拽导致列变化时触发，支持 `v-model:columns` | `(columns: ProTableColumnType[], action: 'resize' \| 'drag') => void`                                              |

### 插槽

| 名称            | 说明                     | 参数                                                       |
| --------------- | ------------------------ | ---------------------------------------------------------- |
| rowDragGhost    | 自定义拖拽行时的提示内容 | `RowDragGhostArg`（详见官网 `docs/component/table.md`）    |
| columnDragGhost | 自定义拖拽列时的提示内容 | `ColumnDragGhostArg`（详见官网 `docs/component/table.md`） |
