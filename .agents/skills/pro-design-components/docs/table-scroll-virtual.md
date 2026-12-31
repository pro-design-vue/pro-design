## ProTable - 滚动、固定与虚拟滚动

表格「滚动、固定与虚拟滚动」主题的 API 速查。权威示例与完整说明见根目录 `docs/component/table-scroll-virtual.md`。

覆盖固定表头/列、页面级吸顶吸底、高度自适应、虚拟滚动，以及滚动到指定位置与渲染性能相关配置。

## 固定表头和列

对于列数很多的数据，可以固定前后的列，横向滚动查看其它数据；对于数据量大且无分页的数据，可以固定表头，竖向滚动查看。行和列都很多时建议开启 `virtual` 虚拟滚动。

- 给列设置 `fixed: 'left'` 或 `fixed: 'right'` 固定列。
- 设置 `scroll="{ x: 1500 }"` 或给每列设置宽度；当 `scroll.x` 或列宽总和超过表格宽度时出现横向滚动条。
- 设置 `scroll="{ y: 300 }"`、`height` 或 `maxHeight` 设置表格高度（单位同 CSS）。`height` 固定高度，`maxHeight` 自适应，二者与 `scroll.y` 一般只需设置一个。
- 横向/纵向滚动条为全平台统一的 6px 悬浮自绘样式（Mac/Win 外观一致、不占布局宽度，支持暗黑模式），悬停或滚动时显现。

## 表头吸顶 / 分页吸底

- 页面级吸附默认开启，由 `sticky` 统管表头吸顶、总结栏吸附、分页器与横向滚动条吸底；`sticky` 为 `boolean | TableStickyConfig`，`false` 全关、`true`/不设置全开，对象形式可按需关闭某层（如 `sticky: { pagination: false }`）。
- 偏移仅保留 `offsetTop` / `offsetBottom` 两个基准，同侧多层位置由层高自动叠加：`sticky: { offsetTop: 80, offsetBottom: 60 }`。总结栏是否吸附由 `sticky.summary` 控制，吸顶/吸底由 `summaryPosition` 决定。
- 五层吸附均为原生 CSS `position: sticky`，**参考系是祖先链上最近的滚动容器，而非固定相对 `window`**：相对 `window` 吸附需表格到 `body` 之间所有祖先 `overflow: visible`（任意祖先 `overflow: hidden/auto/scroll/clip` 都会截断或劫持吸附）；相对容器吸附需用固定高度 + `overflow: auto` 的容器包裹表格。
- 设置了 `height`、`scroll.y`、`maxHeight` 或 `auto-height` 时表体内部纵向滚动、表头常驻，五层吸附整体失效；全屏时用户偏移归零但层间栈高仍叠加，不重叠。

::: tip 排查吸附不生效
依次检查：是否设了 `scroll.y` / `height` / `maxHeight` / `auto-height`（会让吸附关闭）；`sticky` 是否为 `false` 或目标层开关为 `false`；祖先链 `overflow`（相对 `window` 需全部 `visible`，相对容器需固定高度 + `overflow: auto` 并移除中间多余的 `overflow: hidden`）。
:::

## 自动高度

`auto-header-height` 开启表头自动高度；列设置 `autoHeight: true` 开启列自动行高，多行内容（如 `valueType: 'jsonCode'`）会随内容展开。

::: tip 注意
自动表头高度时表头部分会降级到全量渲染，列很多时有一定性能影响；不建议对每一列都设置自动行高。
:::

### 表格高度自适应视口（`auto-height`）

`auto-height` 让表格「表头 + 表体 + 总结栏」自动占满视口剩余高度，使内容区底部（含横向滚动条、分页器）与视口底边对齐，不产生多余的页面滚动：

- **计算口径**：`window.innerHeight - 表格内容区顶部 - 内容区之后兄弟元素占用高度`。后者由 DOM 实测，自动覆盖分页显隐/置顶、横向滚动条（含 Apple 补偿）、`footer` 插槽及其间距，无需手工扣除分页或滚动条高度。
- **总结栏兼容**：总结栏位于内容区内部，单行或多行总结栏增高时由表体自动让出空间，表格总高度与页面底边保持不变；`summary-position="bottom"` 与否均适用。
- **响应式重算**：窗口 `resize`、容器宽度变化（表单/工具栏折行、滚动条显隐）、表格尺寸、分页/总结栏配置变更，以及表单折叠、提示条切换都会触发重算；文档流场景按文档坐标计算，页面滚动不会导致高度漂移。
- **自定义修正**：函数形式 `auto-height={(height) => height - 24}` 可在计算结果上二次调整（全屏态不调用该函数）。
- **全屏态**：进入全屏会自动按视口剩余高度撑满，并临时解除 `max-height` 与 `scroll.y` 对高度的静态约束（`scroll.x` 等横向配置保留），退出全屏后恢复原配置。

## 虚拟滚动

虚拟滚动提升大数据渲染性能，树形数据、展开内容、嵌套子表格、行列合并、固定头/列、横向纵向滚动、吸顶等均支持。

- 虚拟滚动**默认开启**：只要通过 `scroll.y`、`height` 或 `maxHeight` 之一提供高度（`auto-height` / 全屏会自动按视口计算高度），无需设置 `virtual` 即按可视窗口渲染，避免大数据量全量挂载。
- 需要关闭时显式设置 `virtual=false`；仅关闭横向虚拟滚动可设置 `x-virtual=false`。
- 未提供任何高度来源时表格全量渲染，此时无表体内部纵向滚动，虚拟滚动不生效。

## 滚动到指定位置

通过 `scrollTo` 方法滚动到指定位置，默认不开启动画。对于动态行高，虚拟滚动会动态修正行位置，滚动到指定行可能并非预期位置。

## 相关 API

### 表格属性

| 名称                   | 说明                                                                                                                                                                                 | 类型                                                                   | 默认值                  |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------- | ----------------------- |
| scroll                 | 表格是否可滚动及滚动区域宽高，`配置项`（详见 `docs/component/table.md#scroll`）                                                                                                      | `object`                                                               | -                       |
| virtual                | 是否虚拟滚动，包括横向和竖向；有高度来源时默认开启，`false` 显式关闭                                                                                                                 | `boolean`                                                              | `undefined`（默认开启） |
| x-virtual              | 横向是否虚拟滚动                                                                                                                                                                     | `boolean`                                                              | -                       |
| height                 | 表格高度                                                                                                                                                                             | `number \| string`                                                     | -                       |
| min-height             | 表格最小高度                                                                                                                                                                         | `number \| string`                                                     | -                       |
| max-height             | 表格最大高度                                                                                                                                                                         | `number \| string`                                                     | -                       |
| auto-height            | 表格高度自适应剩余视口，开启后自动进入虚拟滚动；函数形式可修正高度                                                                                                                   | `boolean \| ((height: number) => number)`                              | `false`                 |
| auto-header-height     | 是否自动表头高度，开启后全量加载表头部分，有一定性能损耗                                                                                                                             | `boolean`                                                              | `false`                 |
| header-height          | 自定义表头行高，数组按表头行依次设置                                                                                                                                                 | `number \| number[]`                                                   | -                       |
| row-height             | 配置行高，默认按 size 自动调整                                                                                                                                                       | `number \| ((record, isExpandRow, baseHeight) => number \| undefined)` | `undefined`             |
| show-header-scrollbar  | 是否在表头也显示滚动条                                                                                                                                                               | `boolean`                                                              | `false`                 |
| sticky                 | 页面级吸附，`false` 全关；`offsetTop` / `offsetBottom` 控制偏移，`header` / `summary` / `pagination` / `scrollbar` 控制各层；`配置项`（详见 `docs/component/table.md#stickyconfig`） | `boolean \| StickyConfig`                                              | `undefined`（默认开启） |
| animate-rows           | 是否开启动画                                                                                                                                                                         | `boolean`                                                              | -                       |
| ignore-cell-key        | 忽略单元格 VNode 唯一 key，提升自定义组件复用（`cellRenderArgs.key` 始终存在）                                                                                                       | `boolean`                                                              | `false`                 |
| deep-watch-data-source | 是否深度监听 `dataSource` 变化，有一定性能损耗                                                                                                                                       | `boolean`                                                              | `false`                 |
| deep-watch-columns     | 是否深度监听 `columns` 变化，有一定性能损耗                                                                                                                                          | `boolean`                                                              | `false`                 |

### 事件

| 名称   | 说明           | 类型                       |
| ------ | -------------- | -------------------------- |
| scroll | 表格滚动时触发 | `(event: UIEvent) => void` |

### 实例方法

| 名称            | 说明                                                    | 参数                                                               |
| --------------- | ------------------------------------------------------- | ------------------------------------------------------------------ |
| scrollTo        | 滚动到指定位置，优先级 `left > columnIndex > columnKey` | `(pos: Position \| number, behavior?: 'auto' \| 'smooth') => void` |
| scrollLeft      | 当前横向滚动位置                                        | `number`                                                           |
| scrollTop       | 当前纵向滚动位置                                        | `number`                                                           |
| calcTableHeight | 重新计算表格高度                                        | `() => Promise<void>`                                              |
