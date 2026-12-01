## API

### ProLayout

中后台标准布局组件，提供布局形态切换、页头/侧边栏/Tabbar/页脚插槽。

| 参数                                              | 说明                              | 类型                                                                                                                                  | 默认值          |
| ------------------------------------------------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| layout                                            | 布局方式                          | `'sidebar-nav' \| 'sidebar-mixed-nav' \| 'header-nav' \| 'header-sidebar-nav' \| 'mixed-nav' \| 'header-mixed-nav' \| 'full-content'` | `'sidebar-nav'` |
| content-compact                                   | 内容区模式                        | `'wide' \| 'compact'`                                                                                                                 | `'wide'`        |
| content-compact-width                             | 定宽布局宽度                      | `number`                                                                                                                              | `1200`          |
| content-padding / -top / -bottom / -left / -right | 内容区边距                        | `number`                                                                                                                              | `0`             |
| footer-enable                                     | 页脚是否显示                      | `boolean`                                                                                                                             | `false`         |
| footer-fixed                                      | 页脚是否固定                      | `boolean`                                                                                                                             | `true`          |
| footer-height                                     | 页脚高度                          | `number`                                                                                                                              | `32`            |
| header-visible                                    | 顶栏是否显示                      | `boolean`                                                                                                                             | `true`          |
| header-hidden                                     | 顶栏是否隐藏（滚动/鼠标经过控制） | `boolean`                                                                                                                             | `false`         |
| header-height                                     | 顶栏高度                          | `number`                                                                                                                              | `50`            |
| header-mode                                       | 顶栏显示模式                      | `'auto' \| 'auto-scroll' \| 'fixed' \| 'static'`                                                                                      | `'fixed'`       |
| header-theme                                      | 顶栏主题                          | `'auto' \| 'dark' \| 'light'`                                                                                                         | -               |
| header-toggle-sidebar-button                      | 是否显示顶栏切换侧边栏按钮        | `boolean`                                                                                                                             | `true`          |
| is-mobile                                         | 是否移动端显示                    | `boolean`                                                                                                                             | `false`         |
| sidebar-enable                                    | 侧边栏是否显示（v-model）         | `boolean`                                                                                                                             | `true`          |
| sidebar-collapse                                  | 侧边菜单是否折叠（v-model）       | `boolean`                                                                                                                             | `false`         |
| sidebar-collapsed-button                          | 是否显示侧边菜单折叠按钮          | `boolean`                                                                                                                             | `true`          |
| sidebar-collapse-show-title                       | 折叠时是否显示标题                | `boolean`                                                                                                                             | `false`         |
| sidebar-extra-visible                             | 侧边栏扩展区域是否显示（v-model） | `boolean`                                                                                                                             | -               |
| sidebar-extra-collapse                            | 侧边栏扩展区域是否折叠（v-model） | `boolean`                                                                                                                             | `false`         |
| sidebar-extra-collapsed-width                     | 侧边栏扩展区域折叠宽度            | `number`                                                                                                                              | `60`            |
| sidebar-expand-on-hover                           | 侧边栏菜单自动展开状态（v-model） | `boolean`                                                                                                                             | `true`          |
| sidebar-fixed-button                              | 侧边菜单折叠按钮是否固定          | `boolean`                                                                                                                             | `true`          |
| sidebar-hidden                                    | 侧边栏是否隐藏（鼠标经过控制）    | `boolean`                                                                                                                             | `false`         |
| sidebar-mixed-width                               | 混合侧边栏宽度                    | `number`                                                                                                                              | `80`            |
| sidebar-theme                                     | 侧边栏主题                        | `'auto' \| 'dark' \| 'light'`                                                                                                         | `'dark'`        |
| sidebar-width                                     | 侧边栏宽度                        | `number`                                                                                                                              | `200`           |
| side-collapse-width                               | 侧边菜单折叠宽度                  | `number`                                                                                                                              | `60`            |
| sidebar-fixed                                     | 侧边栏是否固定                    | `boolean`                                                                                                                             | `false`         |
| tabbar-enable                                     | tab 是否显示                      | `boolean`                                                                                                                             | `true`          |
| tabbar-height                                     | tab 高度                          | `number`                                                                                                                              | `40`            |
| z-index                                           | zIndex                            | `number`                                                                                                                              | `200`           |

### Events

| 事件名           | 说明                 | 类型         |
| ---------------- | -------------------- | ------------ |
| side-mouse-leave | 侧边菜单鼠标移出事件 | `() => void` |
| toggle-sidebar   | 侧边栏显示隐藏事件   | `() => void` |

### Slots

| 插槽名           | 说明               |
| ---------------- | ------------------ |
| logo             | 侧边栏/顶栏 logo   |
| header           | 顶栏区域           |
| mixed-menu       | 侧边栏混合菜单区域 |
| menu             | 侧边栏菜单区域     |
| side-extra       | 侧边栏额外区域     |
| side-extra-title | 侧边栏额外区域标题 |
| tabbar           | tabbar 区域        |
| content          | 内容区域           |
| content-overlay  | 内容区域遮罩       |
| footer           | 页脚区域           |
| extra            | 额外扩展           |
