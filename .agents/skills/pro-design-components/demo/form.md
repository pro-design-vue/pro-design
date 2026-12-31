## 基本表单

```vue
<script setup lang="tsx">
import { ref } from 'vue'
import { ProForm, ProFieldType, type ProFormItemType } from 'pro-design-vue'
import type { ProFormActionType } from 'pro-design-vue'

const formRef = ref<ProFormActionType>()

const formItems: ProFormItemType[] = [
  {
    fieldType: ProFieldType.GROUP,
    children: [
      {
        name: 'name',
        title: '签约客户名称',
        width: 'md',
        tooltip: '最长为 24 位',
        placeholder: '请输入名称',
        formItemProps: { required: true },
        fieldProps: { maxlength: 24 },
      },
      {
        name: 'company',
        title: '我方公司名称',
        width: 'md',
        placeholder: '请输入名称',
      },
    ],
  },
  {
    name: 'count',
    title: '人数',
    width: 'lg',
    fieldType: ProFieldType.DIGIT,
  },
  {
    name: 'createTime',
    title: '合同生效时间',
    width: 'md',
    fieldType: ProFieldType.DATE,
  },
  {
    name: 'useMode',
    title: '合同约定生效方式',
    width: 'xs',
    fieldType: ProFieldType.SELECT,
    options: [
      { value: 'chapter', label: '盖章后生效' },
      { value: 'sign', label: '签字后生效' },
    ],
  },
  {
    name: 'address',
    title: '详细地址',
    fieldType: ProFieldType.TEXTAREA,
  },
  {
    name: 'areaList',
    title: '区域',
    width: 'md',
    fieldType: ProFieldType.CASCADER,
    request: async () => [
      {
        value: 'zhejiang',
        label: '浙江',
        children: [
          { value: 'hangzhou', label: '杭州', children: [{ value: 'xihu', label: '西湖' }] },
        ],
      },
    ],
  },
]

const handleFinish = async (val: Record<string, any>) => {
  console.log(val)
}
</script>

<template>
  <ProForm ref="formRef" :items="formItems" layout="vertical" @finish="handleFinish" />
</template>
```

## 字段类型

`fieldType` 决定渲染控件；`select` 可用 `valueEnum` 配置选项。完整示例见 `docs/examples/form/field-types.vue`。

```vue
<script setup lang="ts">
import { ProForm, type ProFormItemType } from 'pro-design-vue'

const items: ProFormItemType[] = [
  { name: 'password', title: '密码', fieldType: 'password', width: 'md' },
  {
    name: 'countRange',
    title: '数字区间',
    fieldType: 'digitRange',
    initialValue: [1, 10],
    width: 'md',
  },
  {
    name: 'status',
    title: '状态',
    fieldType: 'select',
    initialValue: 'open',
    valueEnum: { open: { text: '开启' }, closed: { text: '关闭' } },
    width: 'md',
  },
  {
    name: 'level',
    title: '单选',
    fieldType: 'radioGroup',
    options: [
      { label: 'A', value: 'a' },
      { label: 'B', value: 'b' },
    ],
  },
  { name: 'tags', title: '多选', fieldType: 'checkboxGroup', options: ['vue', 'react'] },
  { name: 'agreed', title: '复选', fieldType: 'checkbox', initialValue: true },
  { name: 'enabled', title: '开关', fieldType: 'switch', initialValue: true },
  { name: 'volume', title: '滑动', fieldType: 'slider', initialValue: 30, width: 'md' },
  { name: 'score', title: '评分', fieldType: 'rate', initialValue: 3 },
  { name: 'themeColor', title: '颜色', fieldType: 'color', initialValue: '#1677FF', width: 'md' },
  { name: 'remindTime', title: '时间', fieldType: 'time', initialValue: '09:30:00', width: 'md' },
  {
    name: 'workTime',
    title: '时间区间',
    fieldType: 'timeRange',
    initialValue: ['09:00:00', '18:00:00'],
    width: 'md',
  },
]
</script>

<template>
  <ProForm grid :items="items" />
</template>
```

## 上传

四种上传类型：`uploadButton`、`uploadDragger`、`uploadPicture`、`uploadPictureList`。`customRequest` 接管上传：按钮/拖拽签名为 `(formData, onUploadProgress, option) => Promise<{ success, data }>`；`uploadPictureList` 为 `(formData, onUploadProgress) => Promise<{ success, data }>`；`uploadPicture` 为 `(formData) => Promise<{ url }>`，默认 `isCropper: true` 先弹裁剪框。完整示例见 `docs/examples/form/upload.vue`。

```vue
<script setup lang="ts">
import { ProForm, type ProFormItemType } from 'pro-design-vue'

const mockUpload = async (formData: FormData, onUploadProgress: any, option: any) => {
  const file = option.file as File
  return { success: true, data: { name: file.name, url: URL.createObjectURL(file) } }
}

const items: ProFormItemType[] = [
  {
    name: 'files',
    title: '附件',
    fieldType: 'uploadButton',
    fieldProps: { title: '上传文件', maxCount: 3, customRequest: mockUpload },
  },
  {
    name: 'attachments',
    title: '拖拽上传',
    fieldType: 'uploadDragger',
    fieldProps: { title: '点击或拖拽上传', customRequest: mockUpload },
  },
  {
    name: 'avatar',
    title: '头像',
    fieldType: 'uploadPicture',
    fieldProps: {
      isCropper: false,
      accept: 'image/*',
      customRequest: async (formData: FormData) => ({
        url: URL.createObjectURL(formData.get('avatar') as File),
      }),
    },
  },
  {
    name: 'photos',
    title: '图片列表',
    fieldType: 'uploadPictureList',
    fieldProps: { maxCount: 3, accept: 'image/*', customRequest: mockUpload },
  },
]
</script>

<template>
  <ProForm :items="items" layout="vertical" />
</template>
```

## 栅格布局

```vue
<script setup lang="ts">
import { ProForm, ProFieldType, type ProFormItemType } from 'pro-design-vue'

const formItems: ProFormItemType[] = [
  { name: 'name', title: '姓名', width: 'md' },
  { name: 'age', title: '年龄', width: 'xs', fieldType: ProFieldType.DIGIT },
  { name: 'email', title: '邮箱', width: 'md' },
  { name: 'phone', title: '电话', width: 'md' },
]
</script>

<template>
  <ProForm :items="formItems" grid />
</template>
```

## 只读模式

表单级 `readonly` 切换全部表单项为只读展示；表单项 `readonly` 优先（显式 `false` 可覆盖表单级）。`readonlyProps` 控制只读展示：`emptyText`、`ellipsis`、`tooltip`、`copy`、`autoLine`、`theme`。完整示例见 `docs/examples/form/readonly.vue`。

```vue
<script setup lang="ts">
import { ProForm, type ProFormItemType } from 'pro-design-vue'

const items: ProFormItemType[] = [
  { name: 'name', title: '名称', initialValue: 'Pro Design', width: 'md' },
  {
    name: 'status',
    title: '状态',
    fieldType: 'select',
    initialValue: 'open',
    valueEnum: { open: { text: '开启' } },
    width: 'md',
  },
  { name: 'empty', title: '空值字段', width: 'md' },
  {
    name: 'locked',
    title: '始终只读',
    initialValue: '表单项 readonly 优先',
    readonly: true,
    width: 'md',
  },
  {
    name: 'editable',
    title: '始终可编辑',
    initialValue: 'readonly: false 覆盖表单级',
    readonly: false,
    width: 'md',
  },
]
</script>

<template>
  <ProForm
    grid
    readonly
    :readonly-props="{ copy: true, tooltip: true, emptyText: '未填写' }"
    :items="items"
    :submitter="false"
  />
</template>
```

## 表单联动

```vue
<script setup lang="ts">
import { ProForm, ProFieldType, type ProFormItemType } from 'pro-design-vue'

const formItems: ProFormItemType[] = [
  {
    name: 'type',
    title: '类型',
    fieldType: ProFieldType.SELECT,
    width: 'md',
    initialValue: 'a',
    options: [
      { value: 'a', label: '类型A' },
      { value: 'b', label: '类型B' },
    ],
  },
  {
    name: 'name',
    title: '名称',
    width: 'md',
    // 当 type 为 'b' 时禁用
    disabled: (formData) => formData.type === 'b',
  },
  {
    name: 'address',
    title: '地址',
    fieldType: ProFieldType.TEXTAREA,
    // 使用 linkage 配置联动
    linkage: {
      hidden: (value, formData) => (formData.type === 'a' ? ['address'] : []),
    },
  },
]
</script>

<template>
  <ProForm :items="formItems" layout="vertical" />
</template>
```

## 远程数据加载

```vue
<script setup lang="ts">
import { ProForm, ProFieldType, type ProFormItemType } from 'pro-design-vue'

const formItems: ProFormItemType[] = [
  {
    name: 'name',
    title: '名称',
    width: 'md',
  },
  {
    name: 'categoryId',
    title: '分类',
    fieldType: ProFieldType.SELECT,
    width: 'md',
    request: async (params) => {
      // params 包含 dependencies 映射的值
      return [
        { value: '1', label: '分类1' },
        { value: '2', label: '分类2' },
      ]
    },
  },
]

const fetchDetail = async (params: Record<string, any>) => {
  // 从后端获取详情
  return { name: 'Pro Design', categoryId: '1' }
}
</script>

<template>
  <ProForm :items="formItems" :request="fetchDetail" :params="{ id: '100' }" />
</template>
```

## 值转换

`convertValue` 回显前置转换；`transform` 提交时转换：返回基本类型替换原值，返回对象则用对象键值替换原字段。表单级 `dateFormatter`（`string`/`number`/`false`/自定义 dayjs 格式串/函数）控制日期提交格式，`omitNil` 剔除空值字段。`syncToUrl` 同步表单值与 URL 查询参数（默认关闭，支持函数自定义 get/set、`syncToUrlAsImportant`、`extraUrlParams`）。完整示例见 `docs/examples/form/value-transform.vue` 与 `docs/examples/form/sync-to-url.vue`。

```vue
<script setup lang="ts">
import { ProForm, type ProFormItemType } from 'pro-design-vue'

const items: ProFormItemType[] = [
  {
    name: 'tags',
    title: '标签',
    fieldType: 'checkboxGroup',
    initialValue: 'vue,react',
    options: ['vue', 'react', 'angular'],
    convertValue: (value) => (typeof value === 'string' ? value.split(',') : value),
    transform: (value) => (Array.isArray(value) ? value.join(',') : value),
  },
  {
    name: 'amount',
    title: '金额（元）',
    fieldType: 'digit',
    initialValue: 12.5,
    // 提交值中 amount 被替换为 amountFen: 1250
    transform: (value) => ({ amountFen: Math.round(value * 100) }),
    width: 'md',
  },
  { name: 'date', title: '日期', fieldType: 'date', initialValue: '2026-12-11', width: 'md' },
]
</script>

<template>
  <ProForm :items="items" date-formatter="string" :omit-nil="true" />
</template>
```

`dateFormatter` 也支持自定义格式串与函数；`syncToUrl` 可把表单值同步到 URL 查询参数：

```vue
<script setup lang="ts">
import { ProForm } from 'pro-design-vue'

const syncToUrl = (values: Record<string, any>, type: 'get' | 'set') => ({
  ...values,
  age: type === 'get' ? Number(values.age) : String(values.age),
})
</script>

<template>
  <ProForm
    :items="[{ name: 'age', title: '年龄', fieldType: 'digit' }]"
    date-formatter="YYYY/MM/DD"
    :sync-to-url="syncToUrl"
    sync-to-url-as-important
    :extra-url-params="{ page: 1 }"
  />
</template>
```

## 校验与提交

`rules` 支持函数做跨字段校验；`requiredMark="optional"` 标注可选；`scrollToFirstError` 失败滚动定位；`finishFailed` 失败回调；`isKeyPressSubmit` 回车提交。完整示例见 `docs/examples/form/validation.vue`。

```vue
<script setup lang="ts">
import { message } from 'ant-design-vue'
import { ProForm, type ProFormItemType } from 'pro-design-vue'

const items: ProFormItemType[] = [
  {
    name: 'username',
    title: '用户名',
    rules: [{ required: true, message: '请输入用户名' }],
    width: 'md',
  },
  {
    name: 'password',
    title: '密码',
    fieldType: 'password',
    rules: [{ required: true }],
    width: 'md',
  },
  {
    name: 'confirmPassword',
    title: '确认密码',
    fieldType: 'password',
    rules: (formData) => [
      { required: true },
      {
        validator: async (_rule, value) => {
          if (value && value !== formData.password)
            return Promise.reject(new Error('两次密码不一致'))
        },
      },
    ],
    width: 'md',
  },
]
</script>

<template>
  <ProForm
    grid
    :items="items"
    required-mark="optional"
    scroll-to-first-error
    is-key-press-submit
    @finish-failed="(e) => message.error(`${e?.errorFields?.length ?? 0} 个字段未通过`)"
  />
</template>
```

## 表单事件

`values-change` 200ms 防抖返回变更字段与全量值 `(changedValues, values)`；`init` 初始化回调（含 `action`）；`finish`/`reset` 提交与重置回调。完整示例见 `docs/examples/form/events.vue`。

```vue
<script setup lang="ts">
import { ProForm, type ProFormItemType } from 'pro-design-vue'

const items: ProFormItemType[] = [
  { name: 'name', title: '名称', width: 'md' },
  { name: 'count', title: '数量', fieldType: 'digit', width: 'md' },
]
</script>

<template>
  <ProForm
    :items="items"
    :initial-values="{ name: 'Pro Design', count: 1 }"
    @values-change="(changedValues, values) => console.log('values-change', changedValues, values)"
    @init="(values, action) => console.log('init', values)"
    @finish="(values) => console.log('finish', values)"
    @reset="(formData) => console.log('reset', formData)"
  />
</template>
```

## 可编辑表格

`fieldType: 'editableTable'`（`ProFieldType.EDITABLE_TABLE`）把可编辑表格直接作为表单项，实现“主表单 + 明细表格”的填写场景。表单项的值就是行数据数组，单元格编辑、增删行都会实时同步给表单，提交、重置、只读、禁用都由 `ProForm` 统一管理，不需要自己封装组件，也不需要再调用 `saveEdit()`。

- 列配置与 `ProTable` 一致，通过 `fieldProps.columns` 传入；`editable.fieldType` 可选 `text`、`digit`、`select`、`date` 等内置编辑器，也可以用 `editable.component` 自定义编辑器。
- 单元格校验写在列的 `editable.rules` 上。可编辑列默认常驻编辑态，不用额外配置。
- 表单项自带汇总校验：提交时只要存在未通过的单元格，就在表单项下提示「表格中有 N 项未通过校验」并阻止提交，错误只标记在对应的单元格上，不会让整张表格变红；修正后提示会实时更新或消失。表单项自身的 `rules`（如 `required`）照常可用。
- 数据行缺少 `rowKey` 时，组件会自动生成临时行标识，不会写入表单值。
- `fieldProps` 还支持 `creatorRecord`（新增行的默认数据，可以是函数）、`creatorButtonProps`（新增按钮配置，`false` 不渲染）、`deleteButtonProps`（删除按钮配置，`false` 不渲染操作列）、`max` / `min`（行数上下限）。
- 只读时表格仅展示数据，不显示新增按钮和操作列；禁用时不能编辑、新增和删除行。

```vue
<script setup lang="ts">
import { message } from 'ant-design-vue'
import {
  ProFieldType,
  ProForm,
  type ProFormItemType,
  type ProTableColumnType,
} from 'pro-design-vue'

interface OrderItem {
  name: string
  count: number
  price: number
  type: string
}

const required = (msg: string) => [{ required: true, message: msg }]

// 列配置同 ProTable：editable.fieldType 可选 text / digit / select / date 等
const columns: ProTableColumnType<OrderItem>[] = [
  {
    title: '商品名称',
    dataIndex: 'name',
    editable: { rules: required('请输入商品名称') },
  },
  {
    title: '数量',
    dataIndex: 'count',
    width: 120,
    editable: {
      fieldType: 'digit',
      fieldProps: { min: 1, precision: 0 },
      rules: required('请输入数量'),
    },
  },
  {
    title: '类型',
    dataIndex: 'type',
    width: 130,
    // valueEnum 同时作为下拉选项与只读时的展示文案
    valueEnum: [
      { value: 'physical', text: '实物' },
      { value: 'virtual', text: '虚拟' },
    ],
    editable: { fieldType: 'select', rules: required('请选择类型') },
  },
]

const formItems: ProFormItemType[] = [
  {
    name: 'orderNo',
    title: '订单编号',
    rules: [{ required: true, message: '请输入订单编号' }],
  },
  {
    name: 'items',
    title: '订单明细',
    fieldType: ProFieldType.EDITABLE_TABLE,
    // 与表格内各列的校验共同生效
    rules: [{ required: true, message: '请添加订单明细' }],
    fieldProps: {
      columns,
      rowKey: 'id',
      max: 5,
      min: 1,
      creatorRecord: () => ({ count: 1, type: 'physical' }),
    },
  },
]

// 数据行没有 id 时，组件会自动生成临时行标识，不会写入表单值
const initialValues = {
  orderNo: 'SO-20261210',
  items: [
    { name: '机械键盘', count: 2, price: 199, type: 'physical' },
    { name: '设计服务', count: 1, price: 500, type: 'virtual' },
  ],
}

const handleFinish = (values: Record<string, any>) => {
  message.success(`提交成功：共 ${values.items.length} 条明细`)
}
</script>

<template>
  <ProForm
    :items="formItems"
    :initial-values="initialValues"
    layout="vertical"
    @finish="handleFinish"
  />
</template>
```

### 可编辑表格支持的表单控件

可编辑表格的内置编辑器优先用 `editable.fieldType`：`text`/`password`/`textarea`、`digit`、`select`、`treeSelect`、`cascader`、`autoComplete`、`checkbox`/`checkboxGroup`、`radioGroup`、`switch`、`slider`、`rate`、`date`/`dateRange`、`time`/`timeRange`。只有自定义组件或按行动态选择组件时才用 `editable.component`。

- 日期/时间类字段值使用字符串即可（数据层统一字符串，编辑时内部转换为 dayjs）。
- Switch/Checkbox 由表格自动适配 `checked` 绑定，无需特殊处理。
- Input/TextArea/InputPassword/InputNumber/Select/TreeSelect/Cascader/AutoComplete/DatePicker/RangePicker/TimePicker/TimeRangePicker 默认开启 `allowClear`，可在 `editable.fieldProps` 中传 `allowClear: false` 覆盖。
- 默认 placeholder 与 Form 一致：输入类「请输入」、选择类「请选择」、区间类 `['请选择', '请选择']`，均走国际化，可在 `editable.fieldProps` 中传 `placeholder` 覆盖。
- `editable.fieldProps` 支持函数形式 `({ record, value, column, recordIndexs, updateValue }) => object`，可按行数据动态设置组件属性，例如 `fieldProps: ({ record }) => ({ disabled: !!record.locked })`。
- `editable.component` 也支持函数形式 `({ record }) => Component`，可按行数据渲染不同表单项，例如 `component: ({ record }) => record.valueType === 'number' ? InputNumber : Input`。
- 这些控件均可通过 `keepEdit: true` 常驻编辑态，并使用相同的 `rules` 校验和 tooltip 错误展示。编辑态下 InputNumber 数字居中、TextArea 撑满单元格，RadioGroup/CheckboxGroup 选项会自动换行且文字不被压缩。
- 大批量可编辑单元格用表格级 `editable.editMode: 'active'`（默认）：普通渲染，点击激活并自动聚焦，点击编辑容器及弹出层之外的任意区域提交并退出（校验失败保持）；`'always'` 则全部常驻编辑；列级 `keepEdit` 可覆盖表格级模式。

完整示例见 `docs/examples/form/editable-components.vue`。

## 自定义渲染

```vue
<script setup lang="tsx">
import { Input } from 'ant-design-vue'
import { ProForm, type ProFormItemType } from 'pro-design-vue'

const formItems: ProFormItemType[] = [
  {
    name: 'custom',
    title: '自定义控件',
    // 使用 renderFormItem 自定义渲染表单项内部控件
    renderFormItem: ({ value, onChange }) => {
      return <Input v-model:value={value} onChange={onChange} placeholder="自定义输入" />
    },
  },
  {
    name: 'fullRender',
    // render 可以完全自定义，包含 label 和整个表单项
    render: ({ formData }) => {
      return <div>当前表单值: {JSON.stringify(formData)}</div>
    },
  },
]
</script>

<template>
  <ProForm :items="formItems" layout="vertical" />
</template>
```

### registerField 全局注册自定义字段

局部自定义用 `renderFormItem`；跨表单复用时用 `registerField(type, Component)` 全局注册（返回仅注销本次注册的句柄，也可用 `unregisterField` 按类型注销，覆盖内置字段后注销自动恢复内置），微前端场景可用 `createFieldRegistry()` 做作用域隔离。完整示例见 `docs/examples/form/register-field.vue`。

```ts
import { defineComponent, h, useAttrs } from 'vue'
import { Form } from 'ant-design-vue'
import { registerField } from 'pro-design-vue'

const MyField = defineComponent({
  props: { value: String, onChange: Function },
  setup(props) {
    const attrs = useAttrs()
    const ctx = Form.useInjectFormItemContext()
    return () =>
      h('input', {
        ...attrs,
        value: props.value,
        onInput: (e) => {
          props.onChange?.(e.target.value)
          ctx.onFieldChange()
        },
      })
  },
})

const dispose = registerField('my-field', MyField)
// 卸载时：dispose()，或 unregisterField('my-field')
```

## 动态表单列表

FormList 的增删复制配置放在对应表单项的 `fieldProps`，子项放在 `children`。行内字段的 `valueEnum`、`options` 等函数可拿到 `rowData`；`params` 收到完整 `formData`，`request(params, index)` 的第二个参数是行索引。

```vue
<script setup lang="ts">
import { h } from 'vue'
import { CopyOutlined, DeleteOutlined } from '@ant-design/icons-vue'
import { ProForm, ProFieldType, type ProFormItemType } from 'pro-design-vue'

const formItems: ProFormItemType[] = [
  {
    name: 'users',
    title: '成员',
    fieldType: ProFieldType.FORM_LIST,
    fieldProps: {
      min: 1,
      max: 5,
      creatorRecord: () => ({ name: '', role: undefined, status: 'enabled' }),
      creatorButtonProps: { creatorButtonText: '添加成员' },
      copyIconProps: { icon: h(CopyOutlined), tooltipText: '复制该成员' },
      deleteIconProps: { icon: h(DeleteOutlined), tooltipText: '删除该成员' },
      actionGuard: {
        beforeAddRow: (_record, _index, count) => (count ?? 0) < 5,
        beforeRemoveRow: (_index, count) => count > 1,
      },
      onAfterAdd: (record, index, count) => console.log('add', record, index, count),
      onAfterRemove: (indexes, count) => console.log('remove', indexes, count),
    },
    children: [
      { name: 'name', title: '姓名', width: 'md' },
      {
        name: 'role',
        title: '角色',
        width: 'sm',
        fieldType: ProFieldType.SELECT,
        valueEnum: (_formData, rowData) => ({
          admin: { text: `管理员（${rowData?.name || '未命名'}）` },
          user: { text: '普通用户' },
        }),
      },
      {
        name: 'status',
        title: '状态',
        fieldType: ProFieldType.SELECT,
        options: ['enabled', 'disabled'],
      },
      {
        key: 'city',
        name: 'city',
        title: '城市',
        fieldType: ProFieldType.SELECT,
        dependencies: ['status'],
        request: async (params, index) => {
          const status = params?.users?.[index ?? 0]?.status
          return status === 'disabled'
            ? []
            : [
                { value: 'hz', label: '杭州' },
                { value: 'sh', label: '上海' },
              ]
        },
      },
      {
        name: 'level',
        title: '级别',
        fieldType: ProFieldType.SELECT,
        options: ['normal', 'vip'],
        linkage: {
          // 行内 linkage.request：level 变化时刷新 benefit
          request: () => ['benefit'],
        },
      },
      {
        key: 'benefit',
        name: 'benefit',
        title: '权益',
        fieldType: ProFieldType.SELECT,
        params: (formData) => ({ users: formData.users }),
        request: async (params, index) => {
          const level = params?.users?.[index ?? 0]?.level
          return level === 'vip'
            ? [{ value: 'vip', label: '专属客服' }]
            : [{ value: 'normal', label: '基础权益' }]
        },
      },
    ],
  },
]
</script>

<template>
  <ProForm :items="formItems" layout="vertical" />
</template>
```

### FormList actionRef

`fieldProps.actionRef` 暴露 `get` / `getList` / `add` / `remove` / `move`。因 `items` 经过 Vue 响应式代理会解包 Vue Ref，请使用回调或 `{ current }` 对象形式。完整示例见 `docs/examples/form/list-action-ref.vue`。

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { Button } from 'ant-design-vue'
import { ProForm, type ListActionType } from 'pro-design-vue'

const actionRef = ref<ListActionType>()
</script>

<template>
  <Button @click="actionRef?.add({ name: '新成员' })">新增</Button>
  <Button @click="actionRef?.move(0, 2)">移动</Button>
  <ProForm
    :items="[
      {
        name: 'users',
        fieldType: 'formList',
        children: [{ name: 'name', title: '姓名' }],
        fieldProps: { actionRef: (action: ListActionType) => (actionRef.value = action) },
      },
    ]"
  />
</template>
```

## FormList 自定义渲染

`fieldProps.creatorRender / actionRender / itemRender` 指定 ProForm 插槽名。插槽参数：`creator` 为 `{ defaultDom, add, count }`，`action` 为 `{ index, action, defaultDom, record }`（`action.add/remove` 可编程增删），`item` 为 `{ listDom, actionDom, record }`（接管整行）。完整示例见 `docs/examples/form/list-custom.vue`。

```vue
<script setup lang="ts">
import { Button, Space } from 'ant-design-vue'
import { ProForm, type ProFormItemType } from 'pro-design-vue'

const items: ProFormItemType[] = [
  {
    name: 'members',
    title: '成员列表',
    fieldType: 'formList',
    fieldProps: {
      rowTitle: '成员 ',
      alwaysShowItemLabel: true,
      isValidateList: true,
      emptyListMessage: '请至少添加一名成员',
      creatorRender: 'members-creator',
      actionRender: 'members-action',
    },
    children: [
      { name: 'name', title: '姓名', rules: [{ required: true }], width: 'md' },
      {
        name: 'role',
        title: '角色',
        fieldType: 'select',
        options: ['member', 'admin'],
        width: 'sm',
      },
    ],
  },
]
</script>

<template>
  <ProForm :items="items">
    <template #members-creator="{ add, count }">
      <Space style="margin-bottom: 12px">
        <Button type="dashed" @click="add({ role: 'member' })">添加成员</Button>
        <Button type="dashed" @click="add({ role: 'admin' })">添加管理员</Button>
        <span>共 {{ count }} 行</span>
      </Space>
    </template>
    <template #members-action="{ index, action, defaultDom }">
      <Space>
        <component :is="defaultDom" />
        <Button type="link" size="small" @click="action.add({ role: 'member' }, index + 1)"
          >后方插入</Button
        >
      </Space>
    </template>
  </ProForm>
</template>
```

## 表单项集合 formSet

`formSet` 把一组固定子项组合为一个表单项，值为子项值按顺序组成的数组（非动态增减），子项放 `children`；非 grid 模式可用 `spaceProps` 控制间距。子项同时注册为独立字段，提交值会同时包含集合数组与各子项键。完整示例见 `docs/examples/form/form-set.vue`。

```vue
<script setup lang="ts">
import { ProForm, type ProFormItemType } from 'pro-design-vue'

const items: ProFormItemType[] = [
  {
    name: 'workTime',
    title: '工作时段',
    fieldType: 'formSet',
    initialValue: ['09:00:00', '18:00:00'],
    children: [
      { name: 'startTime', title: '开始', fieldType: 'time', width: 'sm' },
      { name: 'endTime', title: '结束', fieldType: 'time', width: 'sm' },
    ],
  },
]
</script>

<template>
  <!-- 提交值：{ workTime: ['09:00:00', '18:00:00'], startTime: '09:00:00', endTime: '18:00:00' } -->
  <ProForm :items="items" />
</template>
```

## linkage.request 主动刷新远程选项

`dependencies` 由值变化触发刷新并注入参数；`linkage.request` 由源字段主动指定目标表单项 `key`，目标项通过自己的 `params` 读取表单值。

```vue
<script setup lang="ts">
import { ProForm, ProFieldType, type ProFormItemType } from 'pro-design-vue'

const formItems: ProFormItemType[] = [
  {
    name: 'category',
    title: '分类',
    fieldType: ProFieldType.SELECT,
    options: ['book', 'digital'],
    linkage: {
      request: () => ['goods'],
    },
  },
  {
    key: 'goods',
    name: 'goods',
    title: '商品',
    fieldType: ProFieldType.SELECT,
    params: (formData) => ({ category: formData.category }),
    request: async (params) =>
      params.category === 'book'
        ? [{ value: 'b1', label: 'Vue 设计与实现' }]
        : [{ value: 'd1', label: '键盘' }],
  },
]
</script>

<template>
  <ProForm :items="formItems" />
</template>
```

## 表单全局配置

```vue
<script setup lang="ts">
import { ProConfigProvider, ProForm } from 'pro-design-vue'

const formConfig = {
  labelWidth: 100,
  requiredMark: true,
  colon: true,
  searchText: '查询',
  resetText: '重置',
}
</script>

<template>
  <ProConfigProvider :form="formConfig">
    <ProForm layout-type="QueryFilter" :items="items" />
  </ProConfigProvider>
</template>
```

`searchText`、`resetText` 等查询表单文案只在 `QueryFilter` 布局下生效。
