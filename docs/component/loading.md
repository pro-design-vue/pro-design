---
title: ProLoading 加载中
outline: deep
---

# ProLoading 加载中

ProLoading 用于页面和区块的加载中状态。

## 使用演示

:::demo

loading/basic

:::

### 包裹内容与自定义图标

默认插槽包裹内容区域，`icon` 插槽自定义加载动画，`text` 显示提示文本。

:::demo

loading/content

:::

## API

### Props

| 参数             | 说明             | 类型      | 默认值  |
| ---------------- | ---------------- | --------- | ------- |
| spinning         | 是否为加载中状态 | `boolean` | `false` |
| min-loading-time | 延迟显示阈值（ms）：`spinning` 持续超过该时间才显示加载动画，期间结束加载则不显示，避免短时加载闪烁 | `number`  | 50      |
| text             | 加载提示文本     | `string`  | -       |

### Slots

| 插槽名  | 说明               | 类型 |
| ------- | ------------------ | ---- |
| default | 包裹内容           | -    |
| icon    | 自定义加载动画图标 | -    |
