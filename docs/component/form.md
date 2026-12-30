---
title: ProForm 高级表单
outline: deep
---

# ProForm 高级表单

ProForm 是核心组件之一，高性能表单控件，自带数据域管理。包含数据录入、校验以及对应样式。解决复杂表单控件数据联动，使用配置解决大部分业务问题，使复杂功能简单化实现。ProForm 是根据 JSON Schema 来生成表单。ProForm 会根据 fieldType 来映射成不同的[表单项](#proformitemtype)。

## 何时使用 ProForm？

当你想快速实现一个表单但不想花太多时间去布局时 ProForm 是最好的选择。

ProForm 是基于 Ant Design Vue Form 的 JSON Schema 封装，但在其之上还增加了一些预设行为和多种布局。这些布局之间可以无缝切换，并且拥有公共的 API。

| 布局                                        | 使用场景                                                                                                                      |
| ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| [ProForm](#props)                           | 标准 Form，增加了 `onFinish` 中自动 `loading` 和根据 `request` 自动获取默认值的功能。通过设置 `layoutType` 可以实现所有布局。 |
| [ProModalForm / ProDrawerForm](./modal-form) | 在 ProForm 的基础上增加了 `trigger`，无需维护 `open` 状态。 |
| [ProQueryFilter](./query-filter)            | 一般用于作为筛选表单，需要配合其他数据展示组件使用。                                                                          |
| [ProStepsForm](./steps-form)                | 分步表单，需要配置 `steps` 生成步骤使用。                                                                                     |

## 使用演示

分步表单、Modal 表单、Drawer 表单、查询表单等多种 layout 可以覆盖大部分的使用场景，让我们脱离复杂而且繁琐的表单布局工作，用更少的代码完成更多的功能。

### 基本使用

:::demo

form/basic

:::
### 字段类型

`fieldType` 决定表单项渲染的控件，内置 28 种字段类型与 4 种上传类型。详见 [ProForm - 字段类型与上传](/component/form-field-types)。

### 标签与表单项布局

除了 `ProQueryFilter` 这样固定布局的表单样式，其他表单布局支持配置与 Ant Design Vue 一致的两种布局方式，不支持 `inline` 布局方式。

:::demo

form/layout

:::
### 栅格化布局

同时支持在 `ProForm`, `ProModalForm`, `ProDrawerForm`, `ProStepsForm` 中使用，`ProQueryFilter` 默认使用栅格化布局，无法更改。

:::demo

form/grid

:::
### 表单事件

`values-change` 在字段值变化后 200ms 防抖返回变更字段与全量值 `(changedValues, values)`；`init` 在表单初始化后回调（可拿到 `action`）；`finish` 提交成功、`reset` 点击重置时回调。表单级 `initialValues` 提供默认值，重置时恢复。

:::demo 修改字段观察事件日志

form/events

:::
### 表单方法调用

你可以通过 `formRef` 获取到表单实例的引用，通过引用可以调用表单方法实现表单重置，设置表单，获取表单值等功能。标准模式、`ProQueryFilter`、`ProModalForm` 和 `ProDrawerForm` 均支持。

`ProModalForm` / `ProDrawerForm` 会代理内部表单方法；浮层未打开时内部表单尚未渲染，可通过 `init` 事件的第二个参数 `action` 调用表单方法。

`ProStepsForm` 暴露 `formArrayRef`，可通过 `formRef.value.formArrayRef[current]` 获取当前步骤表单实例。

表单项配置`onChange` 事件最后一个参数都是 `action`，可以在`onChange` 事件内直接使用表单方法，不需要使用 `formRef`，这个所有布局都支持。

:::demo

form/method

:::
### 可编辑表格

`fieldType: 'editableTable'`（`ProFieldType.EDITABLE_TABLE`）可以把可编辑表格直接作为表单项，实现“主表单 + 明细表格”的填写场景，表单项的值就是行数据数组，提交、重置、只读、禁用均由 `ProForm` 统一管理。完整配置与示例见 [ProForm - 可编辑表格表单项](/component/form-editable-table)。

## 专题文档

以下复杂配置已拆分为独立文档，包含完整示例与「相关 API」：

| 专题 | 文档 |
| --- | --- |
| 字段类型与上传 | [ProForm - 字段类型与上传](/component/form-field-types) |
| 只读模式 | [ProForm - 只读模式](/component/form-readonly) |
| 表单联动 | [ProForm - 表单联动](/component/form-linkage) |
| 值转换与 URL 同步 | [ProForm - 值转换与 URL 同步](/component/form-value-transform) |
| 校验与提交 | [ProForm - 校验与提交](/component/form-validation) |
| 动态表单列表与集合 | [ProForm - 动态表单列表与集合](/component/form-list) |
| 自定义渲染 | [ProForm - 自定义渲染](/component/form-custom-render) |
| 注册字段 | [ProForm - 注册字段](/component/form-register-field) |
| 可编辑表格表单项 | [ProForm - 可编辑表格表单项](/component/form-editable-table) |

## 全局配置

ProForm 的标签和校验提示可以通过 `ProConfigProvider` 的 `form` 字段统一设置。`searchText`、`resetText`、`resetOnSubmit`、`labelWidth` 只在 `layout-type="QueryFilter"` 或 `ProQueryFilter` 中生效。

:::demo 表单全局配置
form/global-config
:::

| 配置 | 作用 |
| --- | --- |
| layout | 表单布局（`ProForm` 默认 `vertical`；`ProQueryFilter` 默认按宽度响应式，设为 `vertical` 强制上下布局） |
| labelWidth / labelAlign / labelCol / wrapperCol | 标签和栅格布局 |
| requiredMark / colon | 必填标记与冒号 |
| resetOnSubmit | 提交后是否重置 |
| searchText / resetText | 查询、重置按钮文案 |
| validateMessages | 校验提示文案 |

完整字段请参考 [ProConfigProvider 全局化配置](./config-provider.md#form)。

## API

### Props

| 参数              | 说明                                                                                                                                                                     | 类型                                                                                                         | 默认值                               |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------ | ------------------------------------ |
| colon             | 配置 Form.Item 的 colon 的默认值 (只有在属性 layout 为 horizontal 时有效)                                                                                                | `boolean`                                                                                                    | `true`                               |
| disabled          | 设置全部表单项禁用，表单项单独配置优先级更高                                                                                                                             | `boolean`                                                                                                    | `false`                              |
| required-mark    | 是否展示必选标记，支持 `optional` 表示可选                                                                                                                               | `boolean \| 'optional'`                                                                                       | -                                    |
| label-align       | label 标签的文本对齐方式                                                                                                                                                 | `left` \| `right`                                                                                            | -                                    |
| label-col         | label 标签布局，[Ant Design Vue Col](https://www.antdv.com/components/grid-cn/#col) 的所有属性，设置 `span` `offset` 值，如 `{span: 3, offset: 12}` 或 `sm: {span: 3, offset: 12}` | `ColProps`                                                                                                   | -                                    |
| label-wrap        | label 标签的文本换行方式                                                                                                                                                 | `boolean`                                                                                                    | `false`                              |
| layout            | 表单布局                                                                                                                                                                 | `horizontal`\|`vertical`                                                                                     | `'vertical'`                         |
| form-key          | 表单key，默认不需要配置，系统自动递增                                                                                                                                    | `string`                                                                                                     | -                                    |
| name              | 表单名称，与 [Ant Design Vue Form](https://www.antdv.com/components/form-cn#api) 相同                                                                                             | `string`                                                                                                     | -                                    |
| wrapper-col        | 需要为输入控件设置布局样式时，使用该属性，用法同 labelCol                                                                                                                | `ColProps`                                                                                                   | -                                    |
| validate-messages   | 验证提示模板，与 [Ant Design Vue Form](https://www.antdv.com/components/form-cn#api) 相同                                                                                         | `object`                                                                                                     | -                                    |
| validate-trigger    | 统一设置字段触发验证的时机                                                                                                                                               | `string \\| string[]`                                                                                         | `'change'`                           |
| validate-on-rule-change | 是否在 rules 属性改变后立即触发一次验证                                                                                                                              | `boolean`                                                                                                    | `true`                               |
| scroll-to-first-error | 提交失败自动滚动到第一个错误字段                                                                                                                                       | `boolean \\| ScrollOptions`                                                                                   | `false`                              |
| prefix-cls          | 设置表单的 class 前缀                                                                                                                                                    | `string`                                                                                                     | -                                    |
| label-width         | label 宽度，在 ProQueryFilter 中使用                                                                                                                                    | `number \\| 'auto'`                                                                                           | -                                    |
| loading           | 表单受控加载动画，默认表单内部控制，提交表单时触发                                                                                                                       | `boolean`                                                                                                    | -                                    |
| readonly          | 设置全部表单项只读，表单项单独配置优先级更高                                                                                                                             | `boolean`                                                                                                    | `false`                              |
| readonly-props    | 全部只读表单项的配置，与表单项单独配置合并处理                                                                                                                           | `{ theme?: Theme; customUi?: boolean; tooltip?: boolean \| string; copy?: boolean; emptyText?: string; ellipsis?: boolean; autoLine?: boolean}` | `{ emptyText: '-', ellipsis: true }` |
| grid              | 表单布局的栅格化，基于行（row）和列（col）来定义信息区块的外部框架                                                                                                       | `boolean`                                                                                                    | `false`                              |
| col-props         | 在开启 grid 模式时传递给 Col，表单项单独配置优先级更高，支持 [Ant Design Vue Col](https://www.antdv.com/components/grid-cn/#col) 的所有属性 | `ColProps` | `{ xs: 24 }` |
| row-props         | 在开启 grid 模式时传递给 Row，表单项（group、formList、formSet）单独配置优先级更高，支持 [Ant Design Vue Row](https://www.antdv.com/components/grid-cn/#row) 的所有属性 | `RowProps` | `{ gutter: 16 }` |
| initial-values    | 表单默认值，只有初始化以及重置时生效                                                                                                                                     | `object`                                                                                                     | -                                    |
| request           | 获取表单默认值的网络请求，返回值会和`initialValues` 合并                                                                                                                  | `(params)=>Promise<data>`                                                                                    | -                                    |
| params            | 用于 request 查询的额外参数，变化不会触发重新加载                                                                                                                        | `object`                                                                                                     | -                                    |
| request-abort     | 终止网络请求，初始化有效                                                                                                                                                 | `boolean`                                                                                                    | `false`                              |
| submitter         | 提交按钮相关配置                                                                                                                                                         | `boolean` \| `SubmitterProps`                                                                                | `true`                               |
| items             | 表单的定义，一般是 json 数组，如果是分步表单，需要使用数组嵌套 json 数组来生成多个表单                                                                                   | [`ProFormItemType[]` \| `ProFormItemType[][]`](#proformitemtype)                                             | `[]`                                 |
| show-loading       | 是否显示加载动画（内部加载时），默认表单提交时会显示                                            | `boolean`                                                                                                    | `true`                               |
| submit-on-loading  | 提交时是否显示加载动画                                                                          | `boolean`                                                                                                    | `true`                               |
| grid-submitter     | 提交按钮区域是否使用 grid 布局                                                                  | `boolean`                                                                                                    | `false`                              |
| omit-nil           | 提交和重置时是否删除值为 `null`/`undefined` 的字段                                              | `boolean`                                                                                                    | `true`                               |
| is-key-press-submit | 是否支持回车键提交表单                                                                         | `boolean`                                                                                                    | -                                    |
| auto-focus-first-input | 挂载后自动聚焦第一个可输入字段                                                                 | `boolean`                                                                                                    | `false`                              |
| sync-to-url            | 同步表单值到 URL 查询参数，函数可自定义 get/set 转换                                             | `boolean \| ((values, type: 'get' \| 'set') => values)`                                                       | `false`                              |
| sync-to-url-as-important | 开启 `sync-to-url` 时，回显是否以 URL 参数为主                                                  | `boolean`                                                                                                    | `false`                              |
| extra-url-params       | 同步到 URL 时附带的额外参数                                                                    | `Record<string, any>`                                                                                        | -                                    |
| close-on-finish    | 提交成功后是否自动关闭（Modal/Drawer 表单时有效）                                               | `boolean`                                                                                                    | `true`                               |
| preserve           | 表单卸载后是否保留字段值                                                                        | `boolean`                                                                                                    | `true`（QueryFilter）                |
| layout-type       | 使用的表单布局模式                                                                                                                                                       | `Form` \| `DrawerForm` \| `ModalForm` \| `QueryFilter` \| `StepForm`                                         | `'Form'`                             |
| theme             | 表单主题，支持默认主题和自定义主题                                                                                                                                       | `'custom'`                                                                                                   | `'custom'`                           |
| date-formatter    | 日期格式化模式，支持字符串格式与函数                                                                                                                                    | `'string'` \| `'number'` \| `false` \| `string` \| `((value: Dayjs, fieldType) => string \| number)`        | `'string'`                           |

### Events

| 事件名         | 说明                             | 类型                                    |
| -------------- | -------------------------------- | --------------------------------------- |
| init           | 表单初始化后回调事件             | `(values: any, action: ProFormActionType) => void` |
| finish         | 提交表单且数据验证成功后回调事件 | `(values: T) => Promise<void>`          |
| reset          | 点击重置按钮的回调               | `(formData: T) => void`                 |
| finish-failed  | 提交或校验失败后回调，参数为原始错误 | `(error: any) => void`               |
| values-change  | 表单字段值变化时的回调，200ms 防抖后返回变更字段与全量值 | `(changedValues: Partial<T>, values: T) => void` |
| loading-change | 加载动画变化后的回调事件         | `(loading: boolean) => void`            |
| open-change    | 浮层打开关闭后的回调（模态/抽屉表单有效） | `(open: boolean) => void`         |

### Slots

| 插槽名    | 说明     | 类型                           |
| --------- | -------- | ------------------------------ |
| submitter | 提交按钮 | `{props, action, defaultDoms}` |

### Exposes

| 名称                            | 说明                                                                                                     | 类型                                                  |
| ------------------------------- | -------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| getFieldValue                   | 获取对应字段名的值                                                                                       | `(name: NamePath) => any	`                             |
| getFieldsValue                  | 获取一组字段名对应的值，会按照对应结构返回。默认返回现存字段值，当调用 getFieldsValue(true) 时返回所有值 | `(nameList?: true \| NamePath[]) => object`           |
| resetInitialValues              | 重新设置表单默认值                                                                                       | `(values: object) => void`                            |
| getFieldFormatValue             | 获取格式化之后的单个数据                                                                                 | `(name: NamePath) => any`                             |
| getFieldFormatValueObject       | 获取格式化之后的单个数据                                                                                 | `(name: NamePath) => object`                          |
| validateFieldsReturnFormatValue | 验字段后返回格式化之后的所有数据                                                                         | `(nameList?: NamePath[]) => Promise<object>`          |
| setFieldValue                   | 设置单个表单项的值                                                                                       | `(name: NamePath, value: any) => void`                |
| setFieldsValue                  | 设置表单的值                                                                                             | ` (values: object, isMerge?: boolean = true) => void` |
| resetField                      | 重置字段到 initialValue，并清除验证信息                                                                  | `(name: NamePath) => void`                            |
| clearValidate                   | 移除表单项的校验结果。传入待移除的表单项的 name 属性或者 name 组成的数组，如不传则移除整个表单的校验结果 | `(nameList?: NamePath[]) => void	`                     |
| validateFields                  | 触发表单验证                                                                                             | `(nameList?: NamePath[]) => Promise`                  |
| reset                           | 对整个表单进行重置，将所有字段值重置为初始值并移除校验结果                                               | `() => void`                                          |
| submit                          | 提交表单，与点击 `submit` 按钮效果相同                                                                   | `() => void`                                          |

### ProFormItemType

| 字段名称       | 说明                                                                                                                                         | 类型                                                                                                                                                                                         | 默认值                               |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| key            | 确定这个列的唯一值，一般用于 name 重复的情况                                                                                                 | `string \| number`                                                                                                                                                                           | -                                    |
| originKey      | 保持原始 key，用于 FormList 等组件中追踪表单项                                                                                              | `string \| number`                                                                                                                                                                           | -                                    |
| name           | 与实体映射的 key，数组会被转化 [a,b] => Entity.a.b，支持数字索引                                                                             | `string \| number \| (string \| number)[]`                                                                                                                                                  | -                                    |
| originName     | 保持原始 name，不会被转化 name，用于 FormList 等组件中                                                                                       | `string \| number \| (string \| number)[]`                                                                                                                                                  | -                                    |
| fieldType      | 表单项渲染方式，我们自带了一部分，你也可以自定义 fieldType                                                                                   | [`ProFieldType`](#fieldtype-列表)                                                                                                                                                            | `ProFieldType.TEXT`                  |
| title          | 标题的内容，是 form 中的 label                                                                                                               | `ProVNode \| ((params: { formData: T; readonly?: boolean; rowData?: Entity }) => ProVNode)`                                                                                                  | -                                    |
| tooltip        | 会在 title 旁边展示一个 icon，鼠标浮动之后展示                                                                                               | `string`                                                                                                                                                                                     | -                                    |
| initialValue   | 表单项默认值，类型根据表单项而定                                                                                                             | `any`                                                                                                                                                                                        | -                                    |
| order          | 表单中的权重，权重大排序靠前                                                                                                                 | `number`                                                                                                                                                                                     | -                                    |
| placeholder    | 占位符                                                                                                                                       | `string \| string[]`                                                                                                                                                                         | -                                    |
| width          | Field 的长度，我们归纳了常用的 Field 长度以及适合的场景，支持了一些枚举 "xs" , "sm" , "md" ,"lg" , "xl"                                      | `number \| "xs" \| "sm" \| "md" \| "lg" \| "xl"`                                                                                                                                             | -                                    |
| ignoreWidth    | 是否忽略全局或表单设置的 width，使用组件默认宽度                                                                                            | `boolean`                                                                                                                                                                                    | `false`                              |
| className      | 表单项自定义 class 名称                                                                                                                      | `string`                                                                                                                                                                                     | -                                    |
| customUi       | 是否使用自定义 UI 模式，设置为 true 后 formItemProps 不会自动合并默认样式                                                                    | `boolean`                                                                                                                                                                                    | `false`                              |
| defaultKeyWords | 搜索表单中使用，表单项的默认搜索关键词                                                                                                       | `string`                                                                                                                                                                                     | -                                    |
| grid           | 开启 grid 模式，仅在 `group` 中有效，默认继承表单配置 | `boolean` | - |
| colProps       | 在开启 grid 模式时传递给 Col，支持 [Ant Design Vue Col](https://www.antdv.com/components/grid-cn/#col) 的所有属性 | `ColProps` | `{ xs: 24 }` |
| rowProps       | 在开启 grid 模式时传递给 Row，仅在 `group、formList、formSet` 中有效，支持 [Ant Design Vue Row](https://www.antdv.com/components/grid-cn/#row) 的所有属性 | `RowProps` | `{ gutter: 16 }` |
| spaceProps     | 没有开启 grid 模式时传递给 Space，仅在 `group、formSet` 中有效，支持 [Ant Design Vue Space](https://www.antdv.com/components/space-cn/#api) 的所有属性 | `SpaceProps` | - |
| allowClear     | 可以点击清除图标删除内容                                                                                                                     | `boolean`                                                                                                                                                                                    | `false`                              |
| rules          | 表单验证规则，和 `FormItem` 的 `rules` 相同 | `FormItemProps['rules'] \| ((formData: T, action: ProFormActionType, rowData?: Entity) => FormItemProps['rules'])` | - |
| hidden         | 是否隐藏                                                                                                                                     | `boolean`                                                                                                                                                                                    | `false`                              |
| disabled       | 是否禁用状态                                                                                                                                 | `((formData: T, rowData?: Entity) => boolean) \| boolean`                                                                                                                                    | `false`                              |
| readonly       | 是否只读状态                                                                                                                                 | `((formData: T, rowData?: Entity) => boolean) \| boolean`                                                                                                                                    | `false`                              |
| readonlyProps  | 只读状态配置                                                                                                                                 | `{ theme?: Theme; customUi?: boolean; tooltip?: boolean \| string; copy?: boolean; emptyText?: string; ellipsis?: boolean; autoLine?: boolean}`                                                                                 | `{ emptyText: '-', ellipsis: true }` |
| formItemProps  | [Ant Design Vue FormItem](https://www.antdv.com/components/form-cn/#form-item) 的部分属性                                                              | `FormItemProps \| ((formData: T, config: ProFormItemType<T, FieldType>) => FormItemProps`                                                                                                    | -                                    |
| fieldProps     | Field 的额外属性，不同 Field 值不同                                                                                                          | `((formData: T, action: ProFormActionType, rowData?: Entity) => Record<string, any>) \| Record<string, any>`                                                                                | -                                    |
| extra          | 额外扩展，支持标题及表单控件后方展示                                                                                                         | `{ label?: ProVNode \| ((params: { formData: T; rowData?: Entity }) => ProVNode); item?: ProVNode \| ((params: { formData: T; rowData?: Entity }) => ProVNode) }`                         | -                                    |
| valueEnum      | 部分表单项支持，支持 object 和 Map，Map 是支持其他基础类型作为 key                                                                           | `((formData: T, rowData?: Entity) => ProValueEnumObj \| ProValueEnumMap) \| ProValueEnumObj \| ProValueEnumMap`                                                                                                | -                                    |
| colSize        | 一个表单项占用的格子数量，占比= `colSize*span`，`colSize` 默认为 1，仅在查询表单中生效                                                       | `number`                                                                                                                                                                                     | 1                                    |
| convertValue   | 前置转化，发生在组件获得数据之前，一般是后端直接给前端的数据，有时需要精加工一下                                                             | `(value: any,namePath: NamePath) => string \| boolean \| Record<string, any>`                                                                                                                | -                                    |
| transform      | 提交时转化，发生在提交的时候，一般来说都是吐给后端的存在数据库里的数据                                                                       | `(value: any,namePath: NamePath,allValues: any) => string \| Record<string, any>`                                                                                                           | -                                    |
| options        | 部分表单项支持，select、checkboxGroud、radioGroup、treeSelect等                                                                              | `(string \| number \| RequestOptionsType)[] \| ((formData: T, rowData?: Entity) => (string \| number \| RequestOptionsType)[])`                                                              | -                                    |
| request        | 部分表单项支持，从网络获取`options` 数据                                                                                                      | `(params: U,index?: number) => Promise<(string \| number \| RequestOptionsType)[] \| { success: true; total: number; data: (string \| number \| RequestOptionsType)[] }>`                      | -                                    |
| params         | 用于 request 查询的额外参数，改变了会触发重新加载；函数中收到完整 `formData`，不直接收到 `rowData`                                                | `((formData: T) => Record<string, any>) \| Record<string, any>`                                                                                                                                | -                                    |
| dependencies   | 所依赖的 values 变化后，触发 request 重新执行，并把 values 注入到 params 里                                                                  | `NamePath[]`                                                                                                                                                                                 | -                                    |
| linkage        | 联动功能，可以`清空、禁用、隐藏 ` 其他表单项，也支持触发其他表单项的`request` 请求                                                               | `{ disabled?: Key[] \| ((value: any, formData: any, rowData?: Entity) => Key[]); hidden?: Key[] \| ((value: any, formData: any, rowData?: Entity) => Key[]); clear?: NamePath[] \| ((value: any, formData: any, rowData?: Entity) => NamePath[]); request?: Key[] \| ((value: any, formData: any, rowData?: Entity) => Key[]) }` | -                                    |
| renderFormItem | 自定义渲染表单项的Field，支持`jsx、插槽 ` 等多种渲染方式                                                                                       | `string \| (({value: any; onChange: <T = any>(value: T, ...args: any[]) => void;defaultDom: VNode; formData: T; rowData?: Entity; action: ProFormActionType }) => VNode \| string)`        | -                                    |
| render         | 自定义渲染表单项，包含label                                                                                                                  | `ProVNode \| ((params: { formData: T; defaultDom: VNode; rowData?: Entity }) => ProVNode)`                                                                                                    | -                                    |
| onChange       | 表单项value变化时的回调，在强大`linkage` 下，基本使用不到                                                                                     | `(...args: any[]) => void`                                                                                                                                                                   | -                                    |
| onInit         | 表单项初始化时的回调，此处可以回去到Field的ref                                                                                               | `(ref: any) => void`                                                                                                                                                                         | -                                    |
| children       | 表单控件，`group、formList、formSet` 下有效                                                                                                  | `ProFormItemType<T, FieldType>[] \| ((formData: T, rowData?: Entity) => ProFormItemType<T, FieldType>[])`                                                                                    | -                                    |

#### FormList fieldProps 配置

`fieldType: 'formList'` 的 `fieldProps` 配置、`actionRef` 契约与插槽参数详见 [ProForm - 动态表单列表与集合](/component/form-list#formlist-fieldprops-配置)。

### fieldType 列表

fieldType 是 ProForm 的灵魂，ProForm 会根据 fieldType 来映射成不同的表单项。以下是支持的常见表单项：

| fieldType           | 枚举                               | 说明             |
| ------------------- | ---------------------------------- | ---------------- |
| `text`              | `ProFieldType.TEXT`                | 文本框           |
| `color`             | `ProFieldType.COLOR`               | 颜色选择器       |
| `password`          | `ProFieldType.PASSWORD`            | 密码输入框       |
| `digit`             | `ProFieldType.DIGIT`               | 数字输入框       |
| `digitRange`        | `ProFieldType.DIGIT_RANGE`         | 数字区间输入框   |
| `select`            | `ProFieldType.SELECT`              | 下拉框           |
| `treeSelect`        | `ProFieldType.TREE_SELECT`         | 树形下拉框       |
| `cascader`          | `ProFieldType.CASCADER`            | 级联选择器       |
| `textarea`          | `ProFieldType.TEXTAREA`            | 文本域           |
| `checkbox`          | `ProFieldType.CHECKBOX`            | 多选框           |
| `checkboxGroup`     | `ProFieldType.CHECKBOX_GROUP`      | 多选框组         |
| `radioGroup`        | `ProFieldType.RADIO_GROUP`         | 单选框组         |
| `switch`            | `ProFieldType.SWITCH`              | 开关             |
| `slider`            | `ProFieldType.SLIDER`              | 滑动输入条       |
| `rate`              | `ProFieldType.RATE`                | 星级组件         |
| `date`              | `ProFieldType.DATE`                | 日期             |
| `dateRange`         | `ProFieldType.DATE_RANGE`          | 日期区间         |
| `time`              | `ProFieldType.TIME`                | 时间             |
| `timeRange`         | `ProFieldType.TIME_RANGE`          | 时间区间         |
| `uploadButton`      | `ProFieldType.UPLOAD_BUTTON`       | 上传（按钮）     |
| `uploadDragger`     | `ProFieldType.UPLOAD_DRAGGER`      | 上传（拖拽）     |
| `uploadPicture`     | `ProFieldType.UPLOAD_PICTURE`      | 上传（图片）     |
| `uploadPictureList` | `ProFieldType.UPLOAD_PICTURE_LIST` | 上传（图片列表） |
| `group`             | `ProFieldType.GROUP`               | 分组             |
| `divider`           | `ProFieldType.DIVIDER`             | 分隔线           |
| `formSet`           | `ProFieldType.FORM_SET`            | 表单集合         |
| `formList`          | `ProFieldType.FORM_LIST`           | 表单列表         |
| `editableTable`     | `ProFieldType.EDITABLE_TABLE`      | 可编辑表格       |
