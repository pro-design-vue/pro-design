---
title: ProDrawer 抽屉
outline: deep
---

# ProDrawer 抽屉

ProDrawer 是基于 [Ant Design Vue Drawer](https://www.antdv.com/components/drawer-cn) 的扩展，支持 `Ant Design Vue Drawer` 的所有属性。

## 使用演示

通过 `description` 设置抽屉描述，通过 `showFullscreen` 设置抽屉全屏按钮显示，通过 `defaultFullscreen` 设置抽屉默认全屏显示，其他使用示例请前往 [Ant Design Vue Drawer](https://www.antdv.com/components/drawer-cn) 查看。

:::demo

drawer/basic

:::

### 全屏与扩展区

`show-fullscreen` 在标题右侧显示全屏切换按钮；`extra` 插槽渲染在全屏按钮左侧。

:::demo

drawer/fullscreen

:::

## 全局配置

ProDrawer 可以通过 `ProConfigProvider` 的 `drawer` 字段统一开启全屏按钮。

:::demo 抽屉全局配置
drawer/global-config
:::

完整字段请参考 [ProConfigProvider 全局化配置](./config-provider.md#drawer)。

## API

### Props

| 参数                  | 说明                                                                       | 类型                                           | 默认值              |
| --------------------- | -------------------------------------------------------------------------- | ---------------------------------------------- | ------------------- |
| description           | 抽屉描述                                                                   | `string`                                       | -                   |
| show-fullscreen       | 显示全屏按钮                                                               | `boolean`                                      | `false`             |
| default-fullscreen    | 默认全屏显示                                                               | `boolean`                                      | `false`             |
| autofocus             | 抽屉展开后是否将焦点切换至其 Dom 节点                                      | `boolean`                                      | `false`              |
| body-style            | 可用于设置 Drawer 内容部分的样式                                           | `CSSProperties`                                | -                   |
| class                 | Drawer 容器外层 className 设置，如果需要设置最外层，请使用 rootClassName   | `string`                                       | -                   |
| closable              | 是否显示右上角的关闭按钮                                                   | `boolean`                                      | `true`              |
| content-wrapper-style | 可用于设置 Drawer 包裹内容部分的样式                                       | `CSSProperties`                                | -                   |
| destroy-on-close      | 关闭时销毁 Drawer 里的子元素                                               | `boolean`                                      | `true`             |
| footer-style          | 抽屉页脚部件的样式                                                         | `CSSProperties`                                | -                   |
| force-render          | 预渲染 Drawer 内元素                                                       | `boolean`                                      | `false`             |
| get-container         | 指定 Drawer 挂载的节点，**并在容器内展现**                                 | `() => HTMLElement` \| `Selectors`             | `'body'`            |
| header-style          | 用于设置 Drawer 头部的样式                                                 | `CSSProperties`                                | -                   |
| height                | 高度, 在 `placement` 为 `top` 或 `bottom` 时使用                           | `string` \| `number`                           | 378                 |
| keyboard              | 是否支持键盘 esc 关闭                                                      | `boolean`                                      | `true`              |
| mask                  | 是否展示遮罩                                                               | `boolean`                                      | `true`              |
| mask-closable         | 点击蒙层是否允许关闭                                                       | `boolean`                                      | `true`              |
| mask-style            | 遮罩样式                                                                   | `CSSProperties`                                | -                   |
| placement             | 抽屉的方向                                                                 | `'top'` \| `'right'` \| `'bottom'` \| `'left'` | `'right'`           |
| push                  | 用于设置多层 Drawer 的推动行为                                             | `boolean` \| `{distance: string \| number}`    | `{ distance: 180 }` |
| root-class-name       | 对话框外层容器的类名                                                       | `string`                                       | -                   |
| root-style            | 可用于设置 Drawer 最外层容器的样式，和 `style` 的区别是作用节点包括 `mask` | `CSSProperties`                                | -                   |
| size                  | 预设抽屉宽度（或高度），default `378px` 和 large `736px`                   | `default` \| `large`                           | `default`           |
| style                 | 设计 Drawer 容器样式，如果你只需要设置内容部分请使用 `bodyStyle`           | `CSSProperties`                                | -                   |
| title                 | 标题                                                                       | `string`                                       | -                   |
| open(v-model)         | Drawer 是否可见                                                            | `boolean`                                      | -                   |
| width                 | 宽度                                                                       | `string` \| `number`                           | 378                 |
| z-index               | 设置 Drawer 的 `z-index`                                                   | `number`                                       | 1000                |

### Events

| 事件名            | 说明                                 | 类型                          |
| ----------------- | ------------------------------------ | ----------------------------- |
| close             | 点击遮罩层或右上角叉或取消按钮的回调 | `(e: Event)=>void`            |
| after-open-change | 切换抽屉时动画结束后的回调           | `(open: boolean)=>void`       |
| full-screen       | 点击标题右侧全屏按钮的回调           | `(fullscreen: boolean)=>void` |

实例方法：`open()` / `close()` / `toggleFullscreen()`，可在不改动 `v-model:open` 的情况下命令式控制。

### Slots

| 插槽名      | 说明                 | 类型 |
| ----------- | -------------------- | ---- |
| default     | 抽屉的内容           | -    |
| title       | 抽屉的标题           | -    |
| description | 抽屉的描述           | -    |
| extra       | 抽屉右上角的操作区域 | -    |
| footer      | 抽屉的页脚           | -    |

`description` 与 `extra` 依赖标题区域渲染：设置了 `title`、`description`、`title` / `description` / `extra` 插槽任一即会显示。

### 行为说明

- `show-fullscreen` 未设置时回退全局配置 `drawer.showFullscreen`。
- 移动端下抽屉高度强制全屏，且不显示全屏切换按钮。
- 关闭抽屉时全屏状态重置为 `default-fullscreen`。
