---
title: ProModalForm/ProDrawerForm 浮层表单
outline: deep
---

# ProModalForm/ProDrawerForm 浮层表单

ProModalForm 和 ProDrawerForm 是 ProForm 的一个变体，本质上仍然是个表单。所以无法通过 `footer` 来自定义页脚，如果要定义页脚需要使用 `submitter.render` 或 `submitter` 插槽来进行自定义。这两个表单的表现与 ProForm 相同，可以从 ProForm 直接修改而来。

ProModalForm 组合了 ProModal 和 ProForm 可以减少繁琐的状态管理。

ProDrawerForm 组合了 ProDrawer 和 ProForm 可以减少繁琐的状态管理。

两者的表单默认 `layout="vertical"`（ProModalForm 可通过 `layout` 覆盖，ProDrawerForm 固定为 `vertical`）。

## 使用演示

ProModalForm 和 ProDrawerForm 都提供了 `trigger` 插槽来减少 state 的使用，如果你需要使用 state 来控制，可以使用 `open` 来控制打开与关闭。

### Modal 表单

:::demo

modal-form/modal

:::

### Drawer 表单

:::demo

modal-form/drawer

:::

### 自定义表单按钮

:::demo

modal-form/custom-button

:::

### 使用 open 打开

:::demo

modal-form/open

:::

### 重置表单

由于弹窗加载后，form 并没有加载，所以无法使用 formRef 调用方法，但可以使用 `init` 事件获取 `form action`。

:::demo

modal-form/reset

:::

### 提交超时与关闭确认

`submit-timeout` 设置提交超时时间：`finish` 返回 Promise 期间禁用取消按钮并阻止关闭，Promise 结束或超时后恢复。`close-on-finish="false"` 时提交成功不关闭浮层。`confirm-on-values-change`（默认 `true`）开启后，修改过表单再点取消/关闭会弹出确认框。

:::demo

modal-form/submit-timeout

:::

## API

ProModalForm 或 ProDrawerForm 提供了与 [ProForm](./form.md) 相同的 API，以下的是 ProModalForm 或 ProDrawerForm 独有的 API，同时 `ProForm` 也支持以下 API。

### Props

| 参数                     | 说明                                                              | 类型                    | 默认值  |
| ------------------------ | ----------------------------------------------------------------- | ----------------------- | ------- |
| open(v-model)            | 是否打开                                                          | `boolean`               | -       |
| title                    | 弹框的标题                                                        | `string`                | -       |
| width                    | 弹框的宽度                                                        | `string` \| `number`    | `800`   |
| submit-timeout           | 提交数据时，禁用取消按钮的超时时间（毫秒）                        | `number`                | -       |
| confirm-on-values-change | 数据变化后，关闭弹窗时是否需要确认                                | `boolean`               | `true`  |
| close-on-finish          | 提交成功后是否自动关闭弹窗                                        | `boolean`               | `true`  |
| modal-props              | [ProModalForm 独有] Modal 的 props，使用方式与 [ProModal](./modal) 相同，会与 width/title 合并 | `ProModalProps`         | -       |
| drawer-props             | [ProDrawerForm 独有] Drawer 的 props，使用方式与 [ProDrawer](./drawer) 相同，会与 width/title 合并 | `ProDrawerProps`        | -       |

### Events

| 事件名         | 说明                                                | 类型                                    |
| -------------- | --------------------------------------------------- | --------------------------------------- |
| finish         | 提交数据时触发，如果返回一个 true，会关掉浮层       | `(values: T) => Promise<void \| boolean \| any>` |
| init           | 表单初始化后回调事件，可通过第二个参数获取 form action | `(values: any, action: ProFormActionType) => void` |
| reset          | 点击重置按钮的回调                                  | `(formData: T) => void`                 |
| finish-failed  | 提交表单且数据验证失败后回调，参数为原始错误        | `(error: any) => void`                  |
| values-change  | 表单字段值变化时的回调                              | `(changedValues: Partial<T>, values: T) => void` |
| loading-change | 加载动画变化后的回调事件                            | `(loading: boolean) => void`            |
| open-change    | 浮层打开关闭后的回调事件                            | `(open: boolean) => void`               |

### Slots

| 插槽名    | 说明                                               | 类型                           |
| --------- | -------------------------------------------------- | ------------------------------ |
| trigger   | 用于触发 Modal \| Drawer 打开的 dom，一般是 button，点击自动切换打开状态 | -    |
| title     | 浮层的标题                                         | -    |
| closeIcon | 自定义关闭图标                                     | -    |
| extra     | 浮层右上角额外内容（仅 ProDrawerForm 有效）        | -    |
| submitter | 自定义表单按钮区，与 ProForm 一致                  | `{ props, action, defaultDoms }` |

除上述插槽外，其余插槽（字段级插槽等）会透传给内部 ProForm。`footer` 插槽不可用，按钮区由组件接管并通过 `submitter.teleport` 渲染到浮层页脚。

### Methods

通过 `ref` 调用，方法与 [ProForm](./form.md) 一致（`getFieldValue`、`getFieldsValue`、`setFieldValue`、`setFieldsValue`、`resetInitialValues`、`getFieldFormatValue`、`getFieldFormatValueObject`、`validateFieldsReturnFormatValue`、`resetField`、`clearValidate`、`validateFields`、`reset`、`submit`）。

注意：浮层未打开时内部表单尚未初始化，方法调用无效；可在 `init` 事件中获取 `action` 后使用，或等待浮层打开后再调用。

### 行为说明

- `readonly` 或 `submitter="false"` 时隐藏页脚按钮区。
- 按钮文案默认取 `modalProps.okText` / `modalProps.cancelText`（Drawer 为 `drawerProps.okText` / `drawerProps.cancelText`），缺省为「确认 / 取消」，可通过 `submitter.searchConfig` 覆盖。
- 关闭浮层（动画结束）后自动重置表单；若设置了 `modalProps.destroyOnClose` / `drawerProps.destroyOnClose` 则不重置（随浮层销毁）。
- `finish` 返回真值时：`close-on-finish`（默认 `true`）关闭浮层，否则仅清除「已修改」标记。
- `open` 支持 `v-model:open`；打开/关闭变化触发 `open-change`。
