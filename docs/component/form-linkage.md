---
title: ProForm - 表单联动
outline: deep
---

# ProForm - 表单联动

表单联动是及其常用的功能，由于场景非常多，实现时比较复杂，组件内部支持了各种联动方式，可以满足大多数业务场景。大多数情况下，你不再需要使用 `onChange` 事件手动处理表单联动。

1. 使用表单项 `linkage` 配置，支持 `clear`、`disabled`、`hidden`、`request` 四种配置，还支持函数方式使用，例如：`{hidden: ['name'], clear: ['name'], disabled: ['name'], request: ['city']}`。其中 `request` 用于主动触发目标表单项重新请求远程 options，目标项通过 `key` 指定。
2. 使用函数，表单项很多配置都支持函数类型，如：`title`、`options`、`valueEnum`、`formItemProps`、`readonly`、`disabled`、`rules`、`fieldProps`、`render`、`renderFormItem`。在 `FormList` 内这些函数会收到当前行 `rowData`。
3. 使用表单项 `dependencies` 配置，此配置只针对使用 request 请求的 Field 有效，会根据 `dependencies` 配置的 `namePath` 值变化重新请求，非常适合下拉多级联动功能。在 `FormList` 内依赖路径会自动补全为行内路径，请求参数会按完整路径注入，例如 `users[0].status`。`null`/`undefined` 不会注入，`0`、`false`、空字符串会保留。`dependencies` 只接受 `NamePath[]`，不是函数；如果需要按当前行计算展示或参数，请使用 `valueEnum`、`options`、`params` 等函数，或在 `request(params, index)` 中使用行索引。

:::: details 表单项部分配置类型

```ts
{
  linkage?: {
    disabled?: Key[] | ((value: any, formData: any, rowData?: Entity) => Key[])
    hidden?: Key[] | ((value: any, formData: any, rowData?: Entity) => Key[])
    clear?: NamePath[] | ((value: any, formData: any, rowData?: Entity) => NamePath[])
    request?: Key[] | ((value: any, formData: any, rowData?: Entity) => Key[])
  };
  title?: ProVNode | ((formData: T, rowData?: Entity) => ProVNode);
  options?:
    | (string | number | RequestOptionsType)[]
    | ((formData: T, rowData?: Entity) => (string | number | RequestOptionsType)[]);
  formItemProps?:
    | Record<string, any>
    | ((formData: T, config: ProFormItemType<T, FieldType>, rowData?: Entity) => Record<string, any>);
  readonly?: ((formData: T, rowData?: Entity) => boolean) | boolean
  disabled?: ((formData: T, rowData?: Entity) => boolean) | boolean
  rules?:
    | ((formData: T, action: ProFormActionType, rowData?: Entity) => FormItemProps['rules'])
    | FormItemProps['rules']
  fieldProps?: ((formData: T, rowData?: Entity) => Record<string, any>) | Record<string, any>
  renderFormItem?:
    | string
    | ((config: {
        value: any
        onChange: <T = any>(value: T, ...args: any[]) => void
        defaultDom: VNode
        formData: T
        action: ProFormActionType
        fieldProps?: Record<string, any>
        listName?: NamePath
        name?: NamePath
        rowData?: Entity
      }) => VNode | string)
  render?: ProVNode | ((formData: T, rowData?: Entity) => ProVNode)
  /** @name 依赖字段的name，暂时只在拥有 request 的项目中生效，会自动注入到 params 中 */
  dependencies?: NamePath[]
}
```

::::

::: tip linkage.request 与 dependencies 的区别
`dependencies` 通过字段值变化触发目标字段重新请求，并把依赖值注入 `request.params`；`linkage.request` 由源字段主动指定要刷新的目标字段 `key`，不注入额外参数，目标字段仍可使用自己的 `params` 读取表单数据。若目标字段在 `FormList` 中，目标 `key` 会自动带上行前缀。
:::

::::demo

form/linkage

::::

## 相关 API

### ProFormItemType 联动相关

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| linkage | 联动：清空、禁用、隐藏其他表单项，也支持触发其他表单项的 `request` 请求 | `{ disabled?: Key[] \| ((value, formData, rowData?) => Key[]); hidden?: Key[] \| fn; clear?: NamePath[] \| fn; request?: Key[] \| fn }` | - |
| dependencies | 所依赖的 values 变化后，触发 request 重新执行，并把 values 注入到 params 里 | `NamePath[]` | - |
| disabled | 是否禁用状态 | `((formData: T, rowData?: Entity) => boolean) \| boolean` | `false` |
| readonly | 是否只读状态 | `((formData: T, rowData?: Entity) => boolean) \| boolean` | `false` |
| rules | 表单验证规则，和 `FormItem` 的 `rules` 相同 | `FormItemProps['rules'] \| ((formData: T, action: ProFormActionType, rowData?: Entity) => FormItemProps['rules'])` | - |
| onChange | 表单项 value 变化时的回调，在强大 `linkage` 下，基本使用不到 | `(...args: any[]) => void` | - |
