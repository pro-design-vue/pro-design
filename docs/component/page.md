---
title: ProPage 页面容器
outline: deep
---

# ProPage 页面容器

ProPage 是为了简化页面标题、描述、标签栏、操作按钮等配置，很多页面都需要这些配置，并且风格样式统一，当然可以完全自定义。

## 使用演示

页面包含标题、标签栏、扩展、内容以及尾部区域。

:::demo

page/basic

:::

### 标签页

`tab-list` 配置标签栏，**插槽名与 tab `key` 一致**的插槽会自动渲染为对应标签的内容；`v-model:active-key` 控制激活标签，`on-tab-change` 监听切换。标签项的 `accessCode` 受全局权限码控制。

:::demo

page/tabs

:::

## API

### Props

| 参数                | 说明                                                                | 类型                           | 默认值  |
| ------------------- | ------------------------------------------------------------------- | ------------------------------ | ------- |
| title               | 页面标题                                                            | `string`                                     | -       |
| description         | 页面描述（标题下的内容）                                            | `string`                                     | -       |
| content-class       | 内容区域的class                                                     | `string`                                     | -       |
| content-style       | 内容区域的style                                                     | `CSSProperties`                              | -       |
| page-style          | 页面根节点的style，与全局配置 `page.pageStyle` 合并                 | `CSSProperties`                              | -       |
| content-padding     | 内容区域的内边距                                                    | `number`                                     | 16      |
| header-class        | 头部区域的class                                                     | `string`                                     | -       |
| header-style        | 头部区域的样式                                                      | `CSSProperties`                              | -       |
| footer-class        | 底部区域的class                                                     | `string`                                     | -       |
| auto-content-height | 内容区域高度自适应                                                  | `boolean`                                    | `false` |
| height-offset       | 配合 autoContentHeight 使用，自定义高度偏移值（像素）               | `number`                                     | 0       |
| tab-list            | tab 标题列表，`accessCode` 受全局权限码过滤                         | `(TabPaneProps & { key?: string, accessCode?: string })[]` | -       |
| active-key(v-model) | 激活的tab key，缺省为第一个标签的 key                               | `string` \| `number`           | -       |
| on-tab-change       | 切换标签时的回调                                                    | `(activeKey: string \| number) => void` | -       |
| tab-props           | [Antv Tabs](https://www.antdv.com/components/tabs-cn#api)的属性（`activeKey`/`tabPosition`/`onChange` 由组件接管，传入无效） | `TabsProps`                    | -       |
| loading             | 页面级加载状态，可传入布尔值或 [SpinProps](https://www.antdv.com/components/spin-cn#api) | `boolean` \| `SpinProps` | - |
| content-loading     | 内容级加载状态，可传入布尔值或 [SpinProps](https://www.antdv.com/components/spin-cn#api) | `boolean` \| `SpinProps` | - |

### Slots

| 插槽名      | 说明           | 类型                                                                 |
| ----------- | -------------- | -------------------------------------------------------------------- |
| default     | 页面内容       | `{activeKey: string\|number, offset: {top: number, bottom: number}}` |
| header      | 自定义页面头部 | -                                                                    |
| title       | 自定义页面标题 | -                                                                    |
| description | 自定义页面描述 | -                                                                    |
| extra       | 自定义页面扩展 | -                                                                    |
| footer      | 自定义页面底部 | -                                                                    |
| tabs        | 自定义标签内容 | `{activeKey: string\|number, offset: {top: number, bottom: number}}` |
| `{tab.key}` | 动态插槽：插槽名与 `tab-list` 中某项 `key` 一致时，渲染为该标签的内容（未提供 `tabs` 插槽时的缺省渲染方式） | - |

### 行为说明

- `offset` 插槽参数：开启 `auto-content-height` 时为 `{ top: -contentPadding, bottom: -contentPadding }`（用于抵消内容内边距）；否则为 `{ top: contentOffsetTop, bottom: 0 }`（`contentOffsetTop` 由 ProLayout/ProConfigProvider 注入）。
- `auto-content-height` 按视口高度自动计算内容区高度并开启纵向滚动，`height-offset` 可额外扣减高度（未设置时回退全局配置 `page.heightOffset`）。
- 头部区域仅在设置了 `title`/`description`/`extra` 或对应插槽时渲染。

## 全局配置

ProPage 的样式、class 和高度计算可以通过 `ProConfigProvider` 的 `page` 字段统一设置。

:::demo 页面容器全局配置
page/global-config
:::

完整字段请参考 [ProConfigProvider 全局化配置](./config-provider.md#page)。
