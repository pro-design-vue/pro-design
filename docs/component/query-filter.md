---
title: ProQueryFilter 筛选表单
outline: deep
---

# ProQueryFilter 筛选表单

有些时候表单要与别的组件组合使用，常见的有 Table、List 等，这时候就需要一些特殊形态的表单。ProQueryFilter 解决了配合组件使用的问题，避免了复杂的样式设置。ProTable 中默认支持了 ProQueryFilter 作为自己的筛选表单。

## 使用演示

ProQueryFilter 默认折叠状态下只展示一行表单项，点击展开后显示所有表单项，适合作为数据列表的筛选控件使用。

### 基本使用

:::demo

query-filter/basic

:::

### 默认展开

:::demo

query-filter/expand

:::

### 垂直布局

:::demo

query-filter/vertical

:::

### 隐藏按钮

:::demo

query-filter/hidden

:::

### 受控折叠与重置即查询

`collapsed` 受控时需配合 `@collapse` 更新状态（不支持 `v-model:collapsed`）。`reset-on-submit` 开启后，点击重置会先清空表单再自动触发一次查询。

:::demo

query-filter/controlled

:::

## API

ProQueryFilter 提供了与 [ProForm](./form.md) 相同的 API，以下的是 ProQueryFilter 独有的 API，同时 `ProForm` 也支持以下 API。

### Props

| 参数                      | 说明                                                                                                         | 类型                                       | 默认值    |
| ------------------------- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------ | --------- |
| collapsed                 | 是否折叠超出的表单项，受控模式需配合 `@collapse` 使用（不支持 `v-model:collapsed`）                          | `boolean`                                  | -         |
| default-collapsed         | 默认状态下是否折叠超出的表单项                                                                               | `boolean`                                  | `true`    |
| label-width               | label 宽度，未设置时回退全局配置，最终缺省 `80`                                                              | `number` \| `'auto'`                       | -         |
| span                      | 表单项宽度，支持数字或响应式对象配置                                                                         | `number \| { xs, sm, md, lg, xl, xxl }`    | -         |
| search-text               | 搜索按钮文本                                                                                                 | `string`                                   | `'搜索'`  |
| reset-text                | 重置按钮文本                                                                                                 | `string`                                   | `'重置'`  |
| ignore-rules              | 忽略所有表单项 rule                                                                                          | `boolean`                                  | -         |
| reset-on-submit           | 重置时是否执行提交，未设置时回退全局配置 `form.resetOnSubmit`                                                | `boolean`                                  | -         |
| search-gutter             | 表单项之间的间距                                                                                             | `number`                                   | `24`      |
| show-hidden-num           | 折叠时是否显示隐藏的表单项数量                                                                               | `boolean`                                  | -         |
| default-cols-number       | 默认显示列数                                                                                                 | `number`                                   | -         |
| default-form-items-number | 自定义折叠状态下默认显示的表单控件数量；未设置时按一行控件计算，传入非 `undefined` 值则直接使用 | `number`                                   | -         |
| preserve                  | 折叠时隐藏的表单项是否保留布局占位，`false` 时隐藏项不占空间                                                 | `boolean`                                  | `true`    |
| layout                    | 表单布局，默认按容器宽度断点自动在 `horizontal` / `vertical` 间切换；传 `'vertical'` 强制全宽度上下布局       | `'horizontal' \| 'vertical'`               | -         |

### Events

| 事件名         | 说明                             | 类型                                      |
| -------------- | -------------------------------- | ----------------------------------------- |
| collapse       | 切换表单折叠状态时的回调         | `(collapsed: boolean) => void`            |
| resize         | 宽高变化时的回调                 | `(width: number, height: number) => void` |
| finish         | 提交表单且数据验证成功后回调事件 | `(values: T) => Promise<void>`             |
| init           | 表单初始化后回调事件             | `(values: any, action: ProFormActionType) => void` |
| reset          | 点击重置按钮的回调               | `(formData: T) => void`                   |
| finish-failed  | 提交或校验失败后回调，参数为原始错误 | `(error: any) => void`                 |
| values-change  | 表单字段值变化时的回调           | `(changedValues: Partial<T>, values: T) => void` |
| loading-change | 加载动画变化后的回调事件         | `(loading: boolean) => void`              |

### Slots

| 插槽名    | 说明       | 类型                           |
| --------- | ---------- | ------------------------------ |
| submitter | 提交按钮区 | `{ props, action, defaultDoms }` |

其余插槽（字段级插槽等）会透传给内部 ProForm。自定义 `submitter` 插槽时，内置的展开/折叠按钮会自动追加到按钮区。

### Methods

| 名称    | 说明                                       | 类型                   |
| ------- | ------------------------------------------ | ---------------------- |
| formRef | 内部 ProForm 实例，可调用 ProForm 全部方法 | `Ref<ProFormActionType>` |

实例还直接 expose 全部 `ProFormActionType` 方法，可 `ref.value.submit()` 等直接调用；也可通过 `ref.value.formRef.value` 调用，方法与 [ProForm](./form.md) 一致。

### 行为说明

- 内部强制开启 `grid` 与 `gridSubmitter`，强制关闭 `showLoading`；`layout` 按「实例 > 全局 `queryFilter.layout` > 全局 `form.layout` > `'horizontal'`」回退，实际布局由容器宽度断点自动决定（见下方断点规则，窄容器自动切 `vertical`）；值为 `'vertical'` 时走「强制上下布局」表。
- `is-key-press-submit` 缺省为 `true`（回车提交）。
- `submitter="false"` 时表单强制展开，不显示折叠按钮。
- `search-text` / `reset-text` 未设置时回退全局配置 `form.searchText` / `form.resetText`。
- 容器尺寸变化（100ms 防抖）时触发 `resize` 并重新计算布局。

### 响应式断点规则

注意，断点的值均为表单容器的大小而非视口大小。

#### 默认布局时的规则

| 容器宽度断点          | 单行展示表单列数（包含操作区域） | 默认布局     |
| --------------------- | -------------------------------- | ------------ |
| `≧ 1352px`            | 4 列                             | `horizontal` |
| `≧ 1062px`            | 3 列                             | `horizontal` |
| `≧ 701px && < 1062px` | 3 列                             | `horizontal` |
| `≧ 513px && < 701px`  | 2 列                             | `vertical`   |
| `< 513px`             | 1 列                             | `vertical`   |

#### 强制上下布局时的规则

| 容器宽度断点          | 单行展示表单列数（包含操作区域） |
| --------------------- | -------------------------------- |
| `≧ 1057px`            | 4 列                             |
| `≧ 785px && < 1057px` | 3 列                             |
| `≧ 513px && < 785px`  | 2 列                             |
| `< 513px`             | 1 列                             |
