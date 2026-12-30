## ProForm - 自定义渲染

表单「自定义渲染」主题的 API 速查。权威示例与完整说明见根目录 `docs/component/form-custom-render.md`。

ProForm 内置了很多[Field](./form-field-types#fieldtype-列表)，基本能满足大多数业务场景，当然任何组件不支持自定义，那是不完美的，ProForm 不仅仅支持自定义 `Field`，还支持自定义 `title、extra、render` 等，并且所有都支持使用 `函数|插槽` 两种方式实现，且参数一致。

自定义 Field 支持局部和全局配置，局部使用 `renderFormItem` 配置，全局使用 `registerField` 注册。如果自定义组件希望 `Form.Item` 进行校验展示，你需要 `const {id, onFieldChange, onFieldBlur} = useInjectFormItemContext()` 注入，并调用相应的方法。

支持 Ant Design Vue FormItem 的 `'extra'、'help'` 自定义插槽，使用方式：`formItemProps: {extra: 'custom-item-extra', help: 'custom-item-help'}`。

支持 Ant Design Vue Form Field 的自定义插槽，如：`Input|Select|Checkbox`，根据定义的 `fieldType` 使用，使用方式：`fieldProps: {addonAfter: 'addonAfter', suffix: 'suffix'}`。

1. 使用函数时，需要返回 `jsx|tsx` 或 `h函数` 的 VNode，`((params: { formData: T }) => VNode)`。
2. 使用插槽时，没有固定的 `slot name`，在支持插槽的配置下使用字符串时会优先查找有没有插槽，如：`title: 'custom-title'`，需要在 ProForm 下使用插槽，`<template #custom-title={formData}>我是自定义标题</template>`。

::: tip
在 script setup 下使用 `jsx|tsx` 时，需要设置语言 `<script setup lang="tsx">`。

全局注册：

```ts
import { registerField } from 'pro-design-vue'
import CustomField from '@/components/custom-field'
registerField('custom-field', CustomField)
```

使用时 `fieldType:'custom-field'` 即可，当然全局注册组件也需要满足一些基本条件，参考下方详情。
:::

## 全局注册自定义字段

跨表单复用时用 `registerField(type, Component)` 全局注册，同类型重复注册覆盖旧实现，kebab-case 与 camelCase 归一为同一键；覆盖内置字段后注销会自动恢复内置实现。`registerField` 返回仅注销本次注册的句柄，也可用 `unregisterField(type)` 按类型注销；微前端等场景可用 `createFieldRegistry()` 创建隔离的字段注册表。完整示例见 `docs/examples/form/register-field.vue`。

## 相关 API

### ProFormItemType 自定义渲染相关

| 参数           | 说明                                                                                      | 类型                                                                                                                                                              | 默认值 |
| -------------- | ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| renderFormItem | 自定义渲染表单项的 Field，支持 `jsx、插槽` 等多种渲染方式                                 | `string \| (({ value, onChange, defaultDom, formData, rowData?, action }) => VNode \| string)`                                                                    | -      |
| render         | 自定义渲染表单项，包含 label                                                              | `ProVNode \| ((params: { formData: T; defaultDom: VNode; rowData?: Entity }) => ProVNode)`                                                                        | -      |
| title          | 标题的内容，是 form 中的 label                                                            | `ProVNode \| ((params: { formData: T; readonly?: boolean; rowData?: Entity }) => ProVNode)`                                                                       | -      |
| extra          | 额外扩展，支持标题及表单控件后方展示                                                      | `{ label?: ProVNode \| ((params: { formData: T; rowData?: Entity }) => ProVNode); item?: ProVNode \| ((params: { formData: T; rowData?: Entity }) => ProVNode) }` | -      |
| formItemProps  | [Ant Design Vue FormItem](https://www.antdv.com/components/form-cn/#form-item) 的部分属性 | `FormItemProps \| ((formData: T, config: ProFormItemType<T, FieldType>) => FormItemProps`                                                                         | -      |
