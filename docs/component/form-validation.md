---
title: ProForm - 校验与提交
outline: deep
---

# ProForm - 校验与提交

`rules` 支持函数形式，可依据其他字段值动态生成规则；`requiredMark="optional"` 会给非必填项标注「可选」；`scrollToFirstError` 提交失败自动滚动到第一个错误字段；`finishFailed` 在校验失败时回调；`isKeyPressSubmit` 支持回车提交。

::::demo 空提交触发校验、滚动定位与失败回调

form/validation

::::

## 自定义提交

ProForm 默认内置验证提交，只需要在 `finish` 回调事件中执行业务逻辑即可，比如执行网络请求，当然完全可以自定义提交逻辑。

自定义提交按钮需要使用 `submitter.render` 或 `submitter插槽` 来进行自定义，使用 `submitter.render` 自定义按钮时可以使用 `jsx|tsx` 的方式或使用 `h` 函数，submitter.render 和 submitter 插槽的参数完全一致。

ProForm 支持修改提交按钮位置，使用 `submitter.teleport` 配置可以将提交按钮放到你想要的任意位置，`teleport` 使用 Vue 3 内置的 [Teleport](https://cn.vuejs.org/guide/built-ins/teleport.html) 组件。

1. 使用 `submitter.onSubmit` 事件自定义提交，如果返回一个 `false`，会阻止默认提交，当然如果你确定不使用默认提交时，请一定要返回 `false`，否则默认提交也会执行。
2. 使用 `submitter插槽` 自定义提交按钮配合 `validateFields` 表单实例方法，实现完全自定义。

:::: details submitter 配置类型

```ts
type SubmitterProps<T = Record<string, any>> = {
  /** @name 提交方法 */
  onSubmit?: (formData: T, action?: ProFormActionType) => Promise<boolean | void> | boolean | void
  /** @name 重置方法 */
  onReset?: (formData: T, action?: ProFormActionType) => Promise<boolean | void> | boolean | void
  /** @name 搜索的配置，一般用来配置文本 */
  searchConfig?: {
    /** @name 重置按钮的文本 */
    resetText?: ProVNode
    /** @name 提交按钮的文本 */
    submitText?: ProVNode
  }
  /** @name 提交按钮的 props */
  submitButtonProps?: false | (ButtonProps & { preventDefault?: boolean })
  /** @name 重置按钮的 props */
  resetButtonProps?: false | (ButtonProps & { preventDefault?: boolean })
  /** @name 操作按钮渲染位置 */
  teleport?: string | HTMLElement
  /** @name 反转提交及重置按钮 */
  reverse?: boolean
  /** @name grid布局下 */
  colProps?: ColProps
  /** @name 自定义操作的渲染 */
  render?:
    | ((paramer: {
        props: SubmitterProps & {
          submit: () => void
          reset: () => void
        }
        action: ProFormActionType
        defaultDoms: VNode | VNode[]
      }) => VNode | false)
    | false
}
```

::::

::::demo

form/submitter

::::

`submitter.render`、`onReset` 与 `submitButtonProps` / `resetButtonProps` / `reverse` 等配置可完全接管提交区；配合表单实例的 `validateFieldsReturnFormatValue` / `submit` 可自行控制校验与提交流程。

::::demo 自定义按钮文案、反转顺序、重置回调与 render

form/submitter-custom

::::

## 相关 API

### ProForm Props

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| required-mark | 是否展示必选标记，支持 `optional` 表示可选 | `boolean \| 'optional'` | - |
| validate-trigger | 统一设置字段触发验证的时机 | `string \| string[]` | `'change'` |
| validate-on-rule-change | 是否在 rules 属性改变后立即触发一次验证 | `boolean` | `true` |
| scroll-to-first-error | 提交失败自动滚动到第一个错误字段 | `boolean \| ScrollOptions` | `false` |
| validate-messages | 验证提示模板，与 [Ant Design Vue Form](https://www.antdv.com/components/form-cn#api) 相同 | `object` | - |
| submitter | 提交按钮相关配置 | `boolean \| SubmitterProps` | `true` |
| submit-on-loading | 提交时是否显示加载动画 | `boolean` | `true` |
| is-key-press-submit | 是否支持回车键提交表单 | `boolean` | - |
| auto-focus-first-input | 挂载后自动聚焦第一个可输入字段 | `boolean` | `false` |

### Events

| 事件名 | 说明 | 类型 |
| --- | --- | --- |
| finish | 提交表单且数据验证成功后回调事件 | `(values: T) => Promise<void>` |
| finish-failed | 提交或校验失败后回调，参数为原始错误 | `(error: any) => void` |

### Slots

| 插槽名 | 说明 | 类型 |
| --- | --- | --- |
| submitter | 提交按钮 | `{props, action, defaultDoms}` |
