---
title: ProConfigProvider 全局化配置
outline: deep
---

# ProConfigProvider 全局化配置

`ProConfigProvider` 用来给 Pro 组件设置统一默认值。只需要在应用外层包裹一次，内部的表格、表单、弹窗等组件都会读取这些配置。

组件上显式传入的 props 优先级更高。

## 使用演示

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { RouterView } from 'vue-router'
import { ProConfigProvider } from 'pro-design-vue'

const token = ref({
  colorPrimary: '#1677ff',
})
</script>

<template>
  <ProConfigProvider
    :token
    dark
    pro-prefix-cls="pro1"
    prefix-cls="pro-ant"
    :modal="{
      showFullscreen: true,
      draggable: false,
    }"
    :table="{
      bordered: true,
      pagination: {
        pageSize: 25,
        pageSizeOptions: ['5', '10', '25', '50'],
      },
    }"
  >
    <RouterView />
  </ProConfigProvider>
</template>
```

::: warning
`table.pagination.fieldNames` 会改变 `request` 收到的分页参数名。例如设置 `current: 'pageNum'` 后，请求参数会变成 `pageNum`，如果示例里使用 `params.current` 读取页码，就会拿不到值。
:::

## 全局配置分组

### table

给所有 ProTable 设置默认配置。

| 参数 | 说明 | 类型 |
| --- | ---- | --- |
| animateRows | 行变化动画 | `boolean` |
| bordered | 表格边框 | `boolean` |
| cardBordered | 卡片边框 | `Bordered` |
| childrenColumnName | 树形数据子节点字段名 | `string` |
| expandRowByClick | 点击行展开 | `boolean` |
| selectRowByClick | 点击行选择的全局默认（`rowSelection.selectRowByClick` 优先） | `boolean` |
| rowKey | 默认行 key | `string \| GetRowKey` |
| cardProps | 卡片容器 | `boolean` |
| size | 表格尺寸 | `DensitySize` |
| columnDrag | 列拖拽 | `boolean` |
| columnResizable | 列宽调整 | `boolean` |
| editErrorDisplay | 编辑错误展示方式 | `'inline' \| 'tooltip'` |
| expandIconType | 展开图标类型 | `ExpandIconType` |
| rowHover | 行 hover 高亮 | `boolean` |
| columnEmptyText | 空单元格文本，设为 `false` 关闭空值占位 | `string \| false` |
| highlightSelectRow | 选中行高亮 | `boolean` |
| options | 工具栏配置 | `OptionConfig \| false` |
| pagination | 分页配置 | `TablePaginationConfig` |
| sticky | 吸顶配置 | `boolean \| TableStickyConfig` |
| summaryPosition | 汇总行位置 | `SummaryPosition` |
| dateFormatter | 日期格式化 | `ProTableDateFormatter` |

**合并规则（2.0 统一）**：`实例显式值（!== undefined）> 全局 table 配置 > 默认值`。其中 `pagination` 是唯一对全局与实例做深合并的字段，`options`（含 `options.search`）与 `sticky` 各字段均按浅覆盖合并；`sticky`、`pagination` 的实例默认值为 `undefined`，因此全局配置（如 `sticky: false`）可正常生效。

详细示例见 [ProTable 全局配置](./table.md#全局配置)，受控状态口径见 [受控状态矩阵](../guide/advanced/table-controlled-state.md)。

### form

给 Pro 表单组件设置默认配置。`labelWidth`、`searchText`、`resetText`、`resetOnSubmit` 只在 `layout-type="QueryFilter"` 或 `ProQueryFilter` 中生效；普通 `ProForm` 主要使用 `layout`、`colon`、`requiredMark`、`validateMessages`、`labelAlign`、`labelCol`、`wrapperCol`。

| 参数 | 说明 | 类型 |
| --- | ---- | --- |
| layout | 表单布局，实例值优先；普通 `ProForm` 缺省 `vertical`，`ProQueryFilter` 在无 `queryFilter.layout` 时回退此项（缺省按容器宽度断点响应式） | `FormProps['layout']` |
| validateMessages | 校验提示文案 | `ValidateMessages` |
| requiredMark | 必填标记 | `boolean \| 'optional'` |
| colon | label 后是否显示冒号 | `boolean` |
| resetOnSubmit | 重置时是否执行提交（仅 QueryFilter） | `boolean` |
| labelWidth | label 宽度 | `number \| 'auto'` |
| searchText | 查询按钮文案 | `string` |
| resetText | 重置按钮文案 | `string` |
| labelAlign | label 对齐 | `FormLabelAlign` |
| labelCol | label 栅格 | `ColProps` |
| wrapperCol | 内容栅格 | `ColProps` |

详细示例见 [ProForm 全局配置](./form.md#全局配置)。

### queryFilter

仅给 `ProQueryFilter`（含 `ProTable` 查询表单）设置默认配置，不影响 `ProForm`。

| 参数 | 说明 | 类型 |
| --- | ---- | --- |
| layout | 查询表单布局，实例值优先，其次 `queryFilter.layout`，再回退 `form.layout`；缺省按容器宽度断点响应式（宽屏横向、窄屏竖向），设为 `'vertical'` 时强制全宽度上下布局 | `FormProps['layout']` |

### modal

| 参数 | 说明 | 类型 |
| --- | ---- | --- |
| draggable | 弹窗是否可拖拽 | `boolean` |
| showFullscreen | 是否显示全屏按钮 | `boolean` |

详细示例见 [ProModal 全局配置](./modal.md#全局配置)。

### drawer

| 参数 | 说明 | 类型 |
| --- | ---- | --- |
| showFullscreen | 是否显示全屏按钮 | `boolean` |

详细示例见 [ProDrawer 全局配置](./drawer.md#全局配置)。

### page

| 参数 | 说明 | 类型 |
| --- | ---- | --- |
| contentClass | 内容区 class | `string` |
| pageStyle | 页面容器样式 | `CSSProperties` |
| contentStyle | 内容区样式 | `CSSProperties` |
| autoContentHeight | 内容区自动高度 | `boolean` |
| headerClass | 头部 class | `string` |
| footerClass | 底部 class | `string` |
| heightOffset | 高度偏移 | `number` |
| contentPadding | 内容区内边距 | `number` |

详细示例见 [ProPage 全局配置](./page.md#全局配置)。

### app

`app` 用来配置全局 Message 和 Notification。

| 分组 | 参数 | 说明 |
| --- | ---- | --- |
| message | top / duration / prefixCls / getContainer / transitionName / maxCount / rtl | 全局消息配置 |
| notification | top / bottom / prefixCls / getContainer / placement / maxCount / rtl | 全局通知配置 |

:::demo 消息和通知的全局配置
config-provider/app
:::

### button

按钮没有独立配置分组，通过顶层 `accessCodes` 控制权限码。

示例见 [ProButton 全局配置](./button.md#全局配置)。

## 顶层 Props

| 参数 | 说明 | 类型 | 默认值 |
| --- | ---- | --- | --- |
| intl | Pro 组件国际化配置 | `IntlType` | `{ ...zhCNIntl, locale: 'default' }`（回退 `zhCNIntl`） |
| proPrefixCls | Pro 组件样式前缀 | `string` | `'pro'` |
| contentOffsetTop | 内容区域顶部偏移，注入 ProPage 的 `offset` 插槽参数与高度计算 | `number` | - |
| dark | 暗黑模式 | `boolean` | `false` |
| token | 主题 token | `Partial<AliasToken>` | - |
| accessCodes | 权限码集合 | `Set<string>` | - |
| compact | 紧凑模式 | `boolean` | `false` |
| viewTransition | 主题切换是否使用 View Transitions API；大表格等超大页面可设为 `false` 跳过整页快照以降低切换开销 | `boolean` | `true` |
| prefixCls | Ant Design Vue 样式前缀 | `string` | `'ant'` |
| locale | 语言包 | `object` | `zh_CN` |
| theme | 主题配置 | `Theme` | - |
| componentSize | 组件尺寸 | `'small' \| 'middle' \| 'large'` | - |
| direction | 文本方向 | `'ltr' \| 'rtl'` | `'ltr'` |
| csp | CSP 配置 | `{ nonce: string }` | - |
| getPopupContainer | 浮层容器 | `Function(triggerNode)` | `() => document.body` |
| space | Space 配置 | `{ size: 'small' \| 'middle' \| 'large' \| number }` | - |
| virtual | 是否开启虚拟滚动 | `boolean` | - |
| wave | 水波纹配置 | `{ disabled?: boolean }` | - |

其余 Ant Design Vue `ConfigProvider` props 会继续透传。

## 主题切换性能

`ProConfigProvider` 默认使用 View Transitions API 实现平滑的明暗主题切换：它会截取整页"旧/新"两张快照再合成。页面节点极多（如大表格）时，整页快照本身开销较大，可能导致切换掉帧。

对超大表格等页面，可设置 `:view-transition="false"` 跳过整页快照、直接翻转主题 class，降低切换开销。默认 `true`，不传则行为不变。

:::demo 大表格主题切换：对比开启/关闭 View Transition
config-provider/view-transition
:::
