---
title: ProClipboard 复制
outline: deep
---

# ProClipboard 复制

ProClipboard 提供一键复制文本到系统剪贴板的能力，基于浏览器 Clipboard API，需在用户点击等交互中触发。支持自定义复制提示，支持微前端子应用复制。

## 使用演示

:::demo

clipboard/basic

:::

### 自定义复制反馈

`:tooltip="false"` 关闭内置的复制提示气泡，仅保留点击复制行为；复制状态变化通过 `copied-change` 事件抛出，可自定义反馈。

:::demo

clipboard/custom-feedback

:::

## API

### Props

| 参数       | 说明              | 类型     | 默认值             |
| ---------- | ----------------- | -------- | ------------------ |
| text       | 复制的文本内容    | `string` | -                  |
| copy-tip   | 复制提示          | `string` | `'点击复制'`       |
| copied-tip | 复制完成提示      | `string` | `'已复制到剪切板'` |
| tooltip    | 是否显示内置复制提示气泡，关闭后复制状态仅通过 `copied-change` 事件抛出 | `boolean` | `true` |

### Events

| 事件名        | 说明                     | 类型                          |
| ------------- | ------------------------ | ----------------------------- |
| copied-change | 复制状态变化时触发（复制成功后短暂延时自动复位为 `false`） | `(copied: boolean) => void` |

### Slots

| 插槽名  | 说明            | 类型 |
| ------- | --------------- | ---- |
| default | 点击复制触发 DOM | -    |
