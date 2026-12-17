---
title: 组件设计
outline: deep
---

# 组件设计

Pro Design Vue 是基于 Ant Design Vue 开发的模板组件，提供了更高级别的抽象，开箱即用，可以显著提升 CRUD 页面的制作效率，让你更加专注于页面本身。

::: info 写在前面

如果你觉得现有组件的封装不够理想，或者不完全符合你的需求，大可以直接使用原生组件，亦或亲手封装一个适合的组件。使用与否，完全取决于你的需求与自由。

:::

## 组件一览

**布局**

- [ProLayout](/component/layout) 解决布局的问题，提供开箱即用的菜单和面包屑功能
- [ProPage](/component/page) 通用页面设计，减少繁杂的 tablist 配置和标题

**数据录入**

- [ProForm](/component/form) 表单模板组件，预设常见布局和行为，支持 30+ 种字段类型
- [ProModalForm](/component/modal-form) 浮层表单，把 ProForm 装进 Modal / Drawer
- [ProQueryFilter](/component/query-filter) 筛选表单，自动折叠、展开与轻量筛选
- [ProStepsForm](/component/steps-form) 分步表单，分步填写并统一提交

**数据展示**

- [ProTable](/component/table) 表格模板组件，抽象网络请求、查询表单、编辑态与表格格式化

**通用 / 反馈**

- [ProButton](/component/button) 解决业务常用的行为，使用更便捷
- [ProClipboard](/component/clipboard) 一键复制，带提示反馈
- [ProCounter](/component/counter) 数字滚动动画
- [ProCropper](/component/cropper) 图片裁剪
- [ProIcon](/component/icon) 统一图标入口，支持组件、字体类名与图片
- [ProSlot](/component/slot) 插槽透传，把内容与事件合并到子节点
- [ProModal](/component/modal) 对话框，支持拖拽与全屏
- [ProDrawer](/component/drawer) 抽屉，支持全屏
- [ProLoading](/component/loading) / [ProSpinner](/component/spinner) 加载状态与加载动画

**配置**

- [ProConfigProvider](/component/config-provider) 全局化配置，统一主题、国际化与各组件默认值

## 与网络请求库配置使用

ProTable 和 ProForm 都集成了请求网络数据的能力，如果你使用了我们约定的参数使用起来会非常简单。

```ts
// ProTable
export type Request<T = DefaultRecordType, U = Record<string, any>> = (
  params: U & {
    pageSize?: number
    current?: number
    keyword?: string
  },
  sorters?: SorterResult<T>[],
  filter?: Record<string, (string | number)[] | null>,
  abort?: AbortController,
) => Promise<Partial<RequestData<T>>>

export type RequestData<T = DefaultRecordType> = {
  data: T[] | undefined
  success?: boolean
  total?: number
} & Record<string, any>
```

```ts
// ProForm
export type ProRequestData<T = Entity, U = Record<string, any>> = (
  params: U,
  index?: number,
) => Promise<T>
```

ProForm 部分 Field 也集成了请求网络数据的能力，`index` 为 ProFormList 中的行索引：

```ts
export type FieldRequestData<U = any> = (
  params: U,
  index?: number,
) => Promise<
  | (string | number | RequestOptionsType)[]
  | {
      success: true
      total: number
      data: (string | number | RequestOptionsType)[]
    }
>
```

- ProTable 的 `request` 会在分页、排序、筛选、查询表单提交以及 `params` 变化时自动调用；`abort` 可用于取消上一次未完成的请求。
- ProForm 的 `request` 用于回填初始值，Field 的 `request` 用于拉取下拉选项，配合 `dependencies` 可实现联动。
