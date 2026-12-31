---
title: ProIcon 图标
outline: deep
---

# ProIcon 图标

ProIcon 提供了一套图标方案，支持组件图标、远程图标、类名图标等多种图标使用方式。

## 使用演示

ProIcon 支持三种图标类型：Vue 组件、远程 URL 图片和 class 类名图标。当 `icon` 属性未设置时，可通过 `component` 插槽提供 SVG 图标；设置 `fallback` 可在无图标时显示默认图标。

:::demo

icon/basic

:::

## API

### Props

| 参数     | 说明                               | 类型                              | 默认值  |
| -------- | ---------------------------------- | --------------------------------- | ------- |
| icon     | 图标，支持组件、远程 URL、class 类名 | `Component` \| `(() => void)` \| `string` | -       |
| fallback | 是否显示默认图标（无 icon 时）     | `boolean`                         | `false` |

### Slots

| 插槽名    | 说明                         | 类型 |
| --------- | ---------------------------- | ---- |
| component | 自定义 SVG 图标，用于 Icon 组件 | `Record<string, any>`（直接作为 SVG 属性展开） |

### 图标解析规则

`icon` 按以下顺序解析：

1. 组件或渲染函数：直接渲染该组件；
2. `http(s)` URL：渲染为 `<img>`；
3. 其他字符串：渲染为类名图标 `<i class="pro-icon pro-icon-{icon}">`，需自行引入对应图标字体/样式；
4. 未设置 `icon` 时：使用 `component` 插槽；
5. 以上均无且 `fallback` 为 `true`：显示内置默认图标。