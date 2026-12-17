---
title: ProCounter 数字动画
outline: deep
---

# ProCounter 数字动画

ProCounter 是数字动画组件，支持数字动画效果。

## 使用演示

通过 `start-val` 和 `end-val` 设置数字动画的开始值和结束值，持续时间 `3000` ms，通过 `prefix` 和 `separator` 设置数字动画的前缀和分隔符

:::demo

counter/basic

:::

### 手动控制

`autoplay="false"` 关闭自动播放，通过 ref 调用 `start()` / `reset()` 手动控制；`started` / `finished` 事件可用于跟踪动画状态。`transition` 可选 vueuse `TransitionPresets` 的预设名（如 `easeOutCubic`）。

:::demo

counter/manual

:::

## API

### Props

| 参数       | 说明           | 类型      | 默认值     |
| ---------- | -------------- | --------- | ---------- |
| startVal   | 起始值         | `number`  | 0          |
| endVal     | 结束值         | `number`  | 2021       |
| duration   | 动画持续时间   | `number`  | 1500       |
| autoplay   | 自动执行       | `boolean` | `true`     |
| prefix     | 前缀           | `string`  | -          |
| suffix     | 后缀           | `string`  | -          |
| separator  | 分隔符         | `string`  | `','`      |
| color      | 字体颜色       | `string`  | -          |
| useEasing  | 是否启用缓动曲线，`false` 时使用默认线性过渡 | `boolean` | `true`     |
| transition | 缓动预设名（vueuse `TransitionPresets` 的键，如 `linear`、`easeInQuad`、`easeOutCubic`），`useEasing` 为 `true` 时生效 | `string`  | `'linear'` |
| decimals   | 保留小数点位数 | `number`  | 0          |
| decimal    | 小数分隔符     | `string`  | `'.'`      |

### Events

| 事件名   | 说明       | 类型       |
| -------- | ---------- | ---------- |
| started  | 动画已开始 | `()=>void` |
| finished | 动画已结束 | `()=>void` |

### Exposes

| 名称  | 说明         | 类型       |
| ----- | ------------ | ---------- |
| start | 开始执行动画 | `()=>void` |
| reset | 重置         | `()=>void` |
