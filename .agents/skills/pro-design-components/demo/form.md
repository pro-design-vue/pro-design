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
