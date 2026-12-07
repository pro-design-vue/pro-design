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

## 集成可编辑表格

`renderFormItem` 插槽可以把二次封装的表格组件作为自定义表单项嵌入 `ProForm`。自定义组件用 `Form.useInjectFormItemContext()` 接入 `Form.Item`，单元格编辑和增删行后通过 `emit('change')` 把最新数据同步到表单（`value/onChange` 契约），提交时直接使用表单数据，无需 `saveEdit()`。

校验交给表格自身处理：列级 `rules` + `defaultEdit: true`，并设置 `editable.editErrorDisplay: 'tooltip'`，每个校验失败的单元格都会红框、左上角显示红色三角，鼠标悬停三角时显示红底 tooltip。不要把表格校验放进表单项的 `rules.validator`——否则 `Form.Item` 的 `status=error` 会传给表格内所有输入控件导致整表变红，且数据变更时会立即触发校验。提交校验改用 `submitter.onSubmit`：调用自定义组件 `defineExpose` 暴露的 `validate()`，失败返回 `false` 阻止提交。

注意：表格内部维护 rawData，增删行后只把数据 emit 给表单即可。不要在 `update:dataSource` 里回写 `:data-source` 绑定的数组，也不要用 `props.value` 的 watch 回写表格数据——数组引用变化会触发表格 `clearEdit()`，清空已注册的校验器，导致多个错误单元格只有第一个被标记。删除行后调用 `clearValidate({ rowKey })` 清理残留校验状态。

editable-table-field.vue（封装的可编辑表格）：

```vue
<script setup lang="ts">
import { Button as AButton, Form, Input, Select } from 'ant-design-vue'
import { ProTable, type ProTableColumnType, type ProTableInstance } from 'pro-design-vue'
import { h, ref } from 'vue'

interface Member {
  id: number
  name: string
  role: string
  email: string
}

const props = defineProps<{
  value?: Member[]
  name?: string
}>()

const emit = defineEmits<{
  change: [value: Member[]]
  'update:value': [value: Member[]]
}>()

const formItemContext = Form.useInjectFormItemContext()
const tableRef = ref<ProTableInstance>()
const innerData = ref<Member[]>(props.value ? props.value.map((item) => ({ ...item })) : [])
const nextId = ref(100)

const roleOptions = [
  { label: '管理员', value: 'admin' },
  { label: '成员', value: 'member' },
]

const syncToForm = (data: Member[]) => {
  const next = data.map((item) => ({ ...item }))
  emit('change', next)
  emit('update:value', next)
  formItemContext.onFieldChange()
}

const onDataSourceChange = (data: Record<string, any>[]) => {
  // 表格内部已维护 rawData，这里只把数据同步给表单，避免回写 dataSource 触发 clearEdit
  syncToForm(data as Member[])
}

const validate = async () => {
  const result = await tableRef.value?.validateAll()
  if (!result?.errors?.length) return true
  const firstError = result.errors[0]
  throw new Error(firstError?.errorList?.[0]?.message || '表格校验未通过')
}

defineExpose({ validate })

const addRow = () => {
  tableRef.value?.addEditRow({
    id: nextId.value++,
    name: '',
    role: 'member',
    email: '',
  })
}

const removeRow = (id: number) => {
  tableRef.value?.removeEditRow(id)
  tableRef.value?.clearValidate({ rowKey: id })
}

const columns: ProTableColumnType[] = [
  {
    title: '姓名',
    dataIndex: 'name',
    editable: {
      component: Input,
      required: true,
      defaultEdit: true,
      rules: [{ required: true, message: '请输入姓名' }],
    },
  },
  {
    title: '角色',
    dataIndex: 'role',
    width: 140,
    valueEnum: {
      admin: { text: '管理员', status: 'success' },
      member: { text: '成员' },
    },
    editable: {
      component: Select,
      defaultEdit: true,
      fieldProps: { options: roleOptions },
    },
  },
  {
    title: '邮箱',
    dataIndex: 'email',
    editable: {
      component: Input,
      defaultEdit: true,
      rules: [{ type: 'email', message: '邮箱格式不正确' }],
    },
  },
  {
    title: '操作',
    key: 'action',
    width: 90,
    fixed: 'right',
    customRender: ({ record }) =>
      h(
        AButton,
        {
          type: 'link',
          size: 'small',
          danger: true,
          onClick: () => removeRow(record.id as number),
        },
        { default: () => '删除' },
      ),
  },
]
</script>

<template>
  <div>
    <AButton type="dashed" style="margin-bottom: 8px" @click="addRow">新增成员</AButton>
    <ProTable
      ref="tableRef"
      row-key="id"
      :columns="columns"
      :data-source="innerData"
      :editable="{ mode: 'cell', trigger: 'click', editErrorDisplay: 'tooltip' }"
      :search="false"
      :pagination="false"
      @update:data-source="onDataSourceChange"
    />
  </div>
</template>
```

主表单：

```vue
<script setup lang="ts">
import { message } from 'ant-design-vue'
import { ProForm, type ProFormItemType } from 'pro-design-vue'
import { ref, useTemplateRef } from 'vue'
import EditableTableField from './editable-table-field.vue'

interface Member {
  id: number
  name: string
  role: string
  email: string
}

interface TableFieldExpose {
  validate: () => Promise<boolean>
}

const submitted = ref<Member[]>([])
const tableFieldRef = useTemplateRef<TableFieldExpose>('tableField')

const initialMembers: Member[] = [
  { id: 1, name: '张三', role: 'admin', email: 'zhangsan@example.com' },
  { id: 2, name: '李四', role: 'member', email: 'lisi@example.com' },
]

const formItems: ProFormItemType[] = [
  {
    name: 'projectName',
    title: '项目名称',
    width: 'md',
    rules: [{ required: true, message: '请输入项目名称' }],
  },
  {
    name: 'members',
    title: '项目成员',
    renderFormItem: '::editableTable',
  },
]

const handleSubmit = async (values: Record<string, any>) => {
  try {
    await tableFieldRef.value?.validate()
  } catch {
    return false
  }
  submitted.value = values.members ?? []
  console.log('submit', values)
  message.success(`提交成功：${values.projectName}，共 ${submitted.value.length} 位成员`)
  return false
}
</script>

<template>
  <ProForm
    :items="formItems"
    layout="vertical"
    :initial-values="{ members: initialMembers }"
    :submitter="{ onSubmit: handleSubmit }"
  >
    <template #editableTable="{ value, onChange }">
      <EditableTableField ref="tableField" name="members" :value="value" @change="onChange" />
    </template>
  </ProForm>
  <pre v-if="submitted.length">{{ submitted }}</pre>
</template>
```

### 可编辑表格支持的表单控件

`editable.component` 可直接使用 antd 表单控件：Input/Password/TextArea、InputNumber、Select、TreeSelect、Cascader、AutoComplete、Checkbox/CheckboxGroup、RadioGroup、Switch、Slider、Rate、DatePicker/RangePicker、TimePicker/TimeRangePicker、Mentions。

- 日期/时间类字段值需用 `dayjs` 对象，不能用字符串。
- Switch/Checkbox 由表格自动适配 `checked` 绑定，无需特殊处理。
- Input/TextArea/InputPassword/InputNumber/Mentions/Select/TreeSelect/Cascader/AutoComplete/DatePicker/RangePicker/TimePicker/TimeRangePicker 默认开启 `allowClear`，可在 `editable.fieldProps` 中传 `allowClear: false` 覆盖。
- 默认 placeholder 与 Form 一致：输入类「请输入」、选择类「请选择」、区间类 `['请选择', '请选择']`，均走国际化，可在 `editable.fieldProps` 中传 `placeholder` 覆盖。
- `editable.fieldProps` 支持函数形式 `({ record, value, column, recordIndexs, updateValue }) => object`，可按行数据动态设置组件属性，例如 `fieldProps: ({ record }) => ({ disabled: !!record.locked })`。
- `editable.component` 也支持函数形式 `({ record }) => Component`，可按行数据渲染不同表单项，例如 `component: ({ record }) => record.valueType === 'number' ? InputNumber : Input`。
- 这些控件均可通过 `defaultEdit: true` 常驻编辑态，并使用相同的 `rules` 校验和 tooltip 错误展示。编辑态下 InputNumber 数字居中、TextArea 撑满单元格，RadioGroup/CheckboxGroup 选项会自动换行且文字不被压缩。
- 大批量可编辑单元格用 `editable.singleActive: true`：默认普通渲染，点击激活并自动聚焦，失焦自检通过退出、失败保持；仅 cell 模式生效，开启后 `defaultEdit`/`keepEdit` 不再常驻。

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
