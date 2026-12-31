## 全局配置

ProPage 可通过 `ProConfigProvider.page` 统一样式、class 和高度计算。完整说明见 `docs/component/config-provider.md#page`。

## API

### ProPage

页面容器，简化页面标题、描述、标签栏、操作按钮等配置。

| 参数                | 说明                                                                      | 类型                                       | 默认值  |
| ------------------- | ------------------------------------------------------------------------- | ------------------------------------------ | ------- |
| title               | 页面标题                                                                  | `string`                                   | -       |
| description         | 页面描述（标题下的内容）                                                  | `string`                                   | -       |
| content-class       | 内容区域的 class                                                          | `string`                                   | -       |
| content-style       | 内容区域的 style                                                          | `CSSProperties`                            | -       |
| page-style          | 页面根节点的 style，与全局配置 `page.pageStyle` 合并                      | `CSSProperties`                            | -       |
| content-padding     | 内容区域的内边距                                                          | `number`                                   | `16`    |
| header-class        | 头部区域的 class                                                          | `string`                                   | -       |
| header-style        | 头部区域的样式                                                            | `CSSProperties`                            | -       |
| footer-class        | 底部区域的 class                                                          | `string`                                   | -       |
| auto-content-height | 内容区域高度自适应                                                        | `boolean`                                  | `false` |
| height-offset       | 配合 autoContentHeight，自定义高度偏移值（px）                            | `number`                                   | `0`     |
| tab-list            | tab 标题列表，`accessCode` 用于权限过滤                                   | `(TabPaneProps & { key?, accessCode? })[]` | -       |
| active-key(v-model) | 激活的 tab key                                                            | `string \| number`                         | -       |
| on-tab-change       | 切换标签时的回调                                                          | `(activeKey: string \| number) => void`    | -       |
| tab-props           | Ant Design Vue Tabs 属性（omit `activeKey` / `tabPosition` / `onChange`） | `TabsProps`                                | -       |
| loading             | 页面级加载状态                                                            | `boolean \| SpinProps`                     | -       |
| content-loading     | 内容级加载状态                                                            | `boolean \| SpinProps`                     | -       |

### Slots

| 插槽名      | 说明                                                 | 作用域                                   |
| ----------- | ---------------------------------------------------- | ---------------------------------------- |
| default     | 页面内容                                             | `{ activeKey, offset: { top, bottom } }` |
| header      | 自定义页面头部                                       | -                                        |
| title       | 自定义页面标题                                       | -                                        |
| description | 自定义页面描述                                       | -                                        |
| extra       | 自定义页面扩展                                       | -                                        |
| footer      | 自定义页面底部                                       | -                                        |
| tabs        | 自定义标签内容                                       | `{ activeKey, offset: { top, bottom } }` |
| `{tab.key}` | 单个标签页内容插槽，支持按 `tab-list[].key` 动态命名 | -                                        |
