---
title: ProModal 对话框
outline: deep
---

# ProModal 对话框

ProModal 是基于 [Ant Design Vue Modal](https://www.antdv.com/components/modal-cn) 的扩展，支持 `Ant Design Vue Modal` 的所有属性。

## 使用演示

通过 `description` 设置对话框描述，通过 `showFullscreen` 设置对话框全屏按钮显示，通过 `defaultFullscreen` 设置对话框默认全屏显示，通过 `draggable` 开启对话框页头拖动，其他使用示例请前往 [Ant Design Vue Modal](https://www.antdv.com/components/modal-cn) 查看。

:::demo

modal/basic

:::

### 拖拽与全屏

`draggable` 开启后按住标题区域拖动弹窗；`show-fullscreen` 在标题右侧显示全屏切换按钮。移动端下弹窗自动全屏。

:::demo

modal/draggable-fullscreen

:::

## 全局配置

ProModal 可以通过 `ProConfigProvider` 的 `modal` 字段统一开启拖拽和全屏按钮。

:::demo 弹窗全局配置
modal/global-config
:::

完整字段请参考 [ProConfigProvider 全局化配置](./config-provider.md#modal)。

## API

### Props

| 参数                | 说明                                              | 类型                                                            | 默认值                |
| ------------------- | ------------------------------------------------- | --------------------------------------------------------------- | --------------------- |
| description         | 对话框描述                                        | `string`                                                        | -                     |
| top                 | 距离页面顶部的距离（px）                        | `number`                                                        | 100                   |
| show-fullscreen     | 显示全屏按钮，未设置时回退全局配置 `modal.showFullscreen` | `boolean`                                                       | `false`               |
| default-fullscreen  | 默认全屏显示                                      | `boolean`                                                       | `false`               |
| draggable           | 开启对话框页头拖动，未设置时回退全局配置 `modal.draggable`；全屏或移动端下自动禁用 | `boolean`                                                       | `false`               |
| autofocus           | 弹窗打开后是否将焦点切换至其 Dom 节点             | `boolean`                                                       | `false`               |
| after-close         | Modal 完全关闭后的回调                            | `function`                                                      | -                     |
| body-style          | Modal body 样式                                   | `CSSProperties`                                                 | -                     |
| cancel-button-props | cancel 按钮 props                                 | [`ButtonProps`](https://www.antdv.com/components/button-cn#api) | -                     |
| cancelText          | 取消按钮文字                                      | `string`                                                        | 取消                  |
| centered            | 垂直居中展示 Modal                                | `boolean`                                                       | `false`               |
| closable            | 是否显示右上角的关闭按钮                          | `boolean`                                                       | `true`                |
| confirm-loading     | 确定按钮 loading                                  | `boolean`                                                       | -                     |
| destroy-on-close    | 关闭时销毁 Modal 里的子元素                       | `boolean`                                                       | `true`               |
| footer              | 当不需要默认底部按钮时，可以设为 `:footer="null"` | `string \| VNode \| (() => VNode) \| null`                        | ` 确定取消按钮`        |
| force-render        | 强制渲染 Modal                                    | `boolean`                                                       | `false`               |
| get-container       | 指定 Modal 挂载的 HTML 节点                       | `(instance): HTMLElement`                                       | `() => document.body` |
| keyboard            | 是否支持键盘 esc 关闭                             | `boolean`                                                       | `true`                |
| mask                | 是否展示遮罩                                      | `boolean`                                                       | `true`                |
| maskClosable        | 点击蒙层是否允许关闭                              | `boolean`                                                       | `true`                |
| maskStyle           | 遮罩样式                                          | `CSSProperties`                                                 | -                     |
| okButtonProps       | ok 按钮 props                                     | [`ButtonProps`](https://www.antdv.com/components/button-cn#api) | -                     |
| okText              | 确认按钮文字                                      | `string`                                                        | `'确定'`              |
| okType              | 确认按钮类型                                      | `string`                                                        | `'primary'`           |
| title               | 标题                                              | `string`                                                        | -                     |
| open(v-model)       | 对话框是否可见                                    | `boolean`                                                       | -                     |
| width               | 宽度                                              | `string`\|`number`                                              | 520                   |
| wrap-class-name     | 对话框外层容器的类名                              | `string`                                                        | -                     |
| z-index             | 设置 Modal 的 `z-index`                           | `number`                                                        | 1000                  |

### Events

| 事件名      | 说明                                 | 类型                          |
| ----------- | ------------------------------------ | ----------------------------- |
| close       | 点击遮罩层或右上角叉或关闭按钮的回调 | `(e: Event)=>void`            |
| cancel      | `close` 的兼容别名                   | `(e: Event)=>void`            |
| ok          | 点击确定回调                         | `(e: MouseEvent)=>void`       |
| full-screen | 点击标题右侧全屏按钮的回调           | `(fullscreen: boolean)=>void` |

实例方法：`open()` / `close()` / `toggleFullscreen()`，可在不改动 `v-model:open` 的情况下命令式控制。

### Slots

| 插槽名      | 说明                   | 类型 |
| ----------- | ---------------------- | ---- |
| default     | 对话框的内容           | -    |
| title       | 对话框的标题           | -    |
| description | 对话框的描述           | -    |
| footer      | 对话框的页脚           | -    |

`description`、全屏按钮、关闭按钮与 `extra` 插槽均依赖标题区域渲染：设置了 `title`、`description`、`title` / `description` / `extra` 插槽任一即会渲染。

### 行为说明

- 移动端下弹窗强制全屏，且不显示全屏切换按钮。
- 全屏状态下拖拽自动禁用；`top` 控制弹窗距页面顶部距离（拖拽模式下为初始位置）。
- 关闭弹窗时全屏状态重置为 `default-fullscreen`。
- 仅支持 `v-model:open`（不支持 antd 旧版 `visible`）。
