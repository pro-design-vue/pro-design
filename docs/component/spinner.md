---
title: ProSpinner 加载动画
outline: deep
---

# ProSpinner 加载动画

ProSpinner 是一个轻量级的加载动画组件，用于在异步操作期间提供视觉反馈。

## 使用演示

通过 `spinning` 控制加载动画的显示状态，通过 `minLoadingTime` 设置延迟显示阈值以避免短时加载闪烁。与 [ProLoading](./loading.md) 的区别：ProSpinner 仅渲染加载动画本身，不包裹内容、无提示文本与自定义图标插槽。

:::demo

spinner/basic

:::

## API

### Props

| 参数           | 说明           | 类型      | 默认值 |
| -------------- | -------------- | --------- | ------ |
| spinning       | 是否为加载中状态 | `boolean` | `false` |
| minLoadingTime | 延迟显示阈值（ms）：`spinning` 持续超过该时间才显示动画，期间结束加载则不显示 | `number`  | 50     |
| class          | 自定义类名       | `string`  | -      |