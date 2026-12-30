## ProTable - 展开与树形表格

表格「展开与树形表格」主题的 API 速查。权威示例与完整说明见根目录 `docs/component/table-expand.md`。

表格支持树形数据展示与额外展开行。树形数据依赖 `children` 字段自动识别，也可通过 `childrenColumnName` 指定其他字段。

## 树形结构

当数据中包含 `children` 字段时会自动展示为树形表格，如需更换字段名或关闭，使用 `children-column-name`。设置 `indent-size` 控制每一层的缩进宽度（px）。

展开图标的位置与样式可通过 `expand-fixed`、`expand-icon-column-index`、`expand-icon-type`、`expand-column-width`、`expand-icon` 等配置，或直接用同名插槽；设置 `expand-row-by-click` 可点击行展开，`row-expandable` 控制特定行是否允许展开。

## 树形展开配置

通过 `children-column-name` 更换嵌套数据字段名，`indent-size` 调整层级缩进，`expand-icon-column-index` 调整展开图标所在列；`default-expanded-row-keys` / `default-expand-all-rows` 指定默认展开的行（同时配置时 `default-expand-all-rows` 优先），`expand-row-by-click` 允许点击整行展开。

## 异步加载子节点

使用 `load-data` 按需加载子节点：`(record) => Promise<RecordType[]>`，返回子节点数组，组件自动挂到 `children-column-name` 字段并刷新。判定优先级：`isLeaf: true` 或 `row-is-leaf(record)` → 叶子；字段为数组 → 已加载（`[]` 为叶子）；字段为 `undefined` / `null` 且配置 `load-data` → 可懒加载。加载中展开图标为 loading 态且防重复，失败触发 `on-load-error`、回滚展开态（`@expand` 同步触发 `false`）并可重试。见 `docs/examples/table/expand-tree-lazy.vue`。

> 注意：`load-data` 与 Ant Design Vue `Tree.loadData` 同名但契约不同，必须**返回子节点数组**；返回 `undefined` 会开发态告警并按加载失败处理，返回其他非数组值会告警并按空数组处理。

## 额外展开行

当表格内容较多不能一次性展示时，通过 `expanded-row-render` 属性或 `#expandedRowRender` 插槽添加可展开的额外内容 `#expandedRowRender="{ record }"`。树形表格和可展开表格不能同时使用：数据中含嵌套子节点时优先按树形渲染。

展开行支持 `v-model:expanded-row-keys` 受控，以及 `default-expanded-row-keys` / `default-expand-all-rows` 默认值；`row-expandable` 同样可用于控制哪些行允许展开。

## 自定义展开图标

内置图标样式由 `expand-icon-type` 控制（`default` 或 `arrow`）；需要完全自定义时，使用 `expand-icon` 属性或 `#expandIcon` 插槽，参数包含 `{ prefixCls, expanded, record, expandable, onExpand, loading }`（`loading` 为树形懒加载进行中），在自定义图标的点击事件中调用 `onExpand(record)` 即可触发展开。同名属性优先级高于插槽。

在额外展开行模式下，展开列的位置与尺寸可通过 `expand-icon-column-index`、`expand-column-width`、`expand-fixed` 调整（树形模式下 `expand-icon-column-index` 指定图标所在列索引）；`expand-fixed` 设为 `true` / `left` 且图标列索引为 `0` 时左固定，设为 `true` / `right` 且图标列索引为表格列数时右固定。

## 相关 API

### 表格属性

| 名称                      | 说明                                                    | 类型                                                                             | 默认值      |
| ------------------------- | ------------------------------------------------------- | -------------------------------------------------------------------------------- | ----------- |
| children-column-name      | 指定树形结构的列名                                      | `string`                                                                         | `children`  |
| indent-size               | 展示树形数据时每层缩进宽度，以 px 为单位                | `number`                                                                         | `15`        |
| default-expand-all-rows   | 初始时是否展开所有行                                    | `boolean`                                                                        | `false`     |
| default-expanded-row-keys | 默认展开的行                                            | `string[]`                                                                       | -           |
| expanded-row-keys         | 展开的行，控制属性，支持 `v-model:expandedRowKeys`      | `string[]`                                                                       | -           |
| expand-fixed              | 控制展开图标是否固定，可选 `true` / `left` / `right`    | `boolean \| string`                                                              | `false`     |
| expand-row-by-click       | 通过点击行来展开子行                                    | `boolean`                                                                        | `false`     |
| expand-icon-column-index  | 自定义展开按钮的列顺序，`-1` 时不展示                   | `number`                                                                         | -           |
| expand-column-width       | 展开列的宽度                                            | `number`                                                                         | `48`        |
| expand-icon-type          | 展开图标样式                                            | `'default' \| 'arrow'`                                                           | `'default'` |
| expanded-row-render       | 额外的展开行，与 `expandedRowRender` 插槽等价，属性优先 | `(opt: { record, index, indent, expanded }) => any`                              | -           |
| expand-icon               | 自定义展开图标，与 `expandIcon` 插槽等价，属性优先      | `(props: { prefixCls, expanded, record, expandable, onExpand, loading }) => any` | -           |
| row-expandable            | 设置是否允许行展开                                      | `(record) => boolean`                                                            | -           |
| load-data                 | 展开未加载节点时异步获取子节点                          | `(record) => Promise<RecordType[]>`                                              | -           |
| on-load-error             | 子节点加载失败回调                                      | `(error: Error, record) => void`                                                 | -           |
| row-is-leaf               | 显式标记叶子行，同时自动识别 `isLeaf: true`             | `(record) => boolean`                                                            | -           |

> `expandFixed` 设为 `true` 或 `left` 且 `expandIconColumnIndex` 未设置或为 `0` 时开启左固定；设为 `true` 或 `right` 且 `expandIconColumnIndex` 为表格列数时开启右固定。

### 事件

| 名称                   | 说明                                             | 类型                               |
| ---------------------- | ------------------------------------------------ | ---------------------------------- |
| expand                 | 点击展开图标时触发                               | `(expanded, record) => void`       |
| expandedRowsChange     | 展开的行变化时触发                               | `(expandedRows) => void`           |
| update:expandedRowKeys | 展开行变化时触发，支持 `v-model:expandedRowKeys` | `(expandedRowKeys: Key[]) => void` |

### 插槽

| 名称              | 说明           | 参数                                                             |
| ----------------- | -------------- | ---------------------------------------------------------------- |
| expandedRowRender | 额外的展开行   | `{ record, index, indent, expanded }`                            |
| expandIcon        | 自定义展开图标 | `{ prefixCls, expanded, record, expandable, onExpand, loading }` |

> `expandIcon`、`expandedRowRender` 同名属性优先级高于插槽。
