# Global Config Docs Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 让使用者在组件文档和全局配置文档中能看懂并试用 ProConfigProvider 的所有全局配置。

**Architecture:** 用一份覆盖检查测试锁定必须新增的示例与文档章节；新增 7 个可运行示例；在各组件文档中加入面向使用者的“全局配置”章节；将 `config-provider.md` 改成按组件分组的说明；同步 `.codebuddy` 与 `.agents` skill 副本。

**Tech Stack:** Vue 3、VitePress `:::demo`、Markdown、Node test runner、Playwright 验证。

---

## File Structure

- Create: `play/src/router/__tests__/globalConfigDocs.test.ts`
- Create: `docs/examples/table/global-config.vue`
- Create: `docs/examples/form/global-config.vue`
- Create: `docs/examples/modal/global-config.vue`
- Create: `docs/examples/drawer/global-config.vue`
- Create: `docs/examples/page/global-config.vue`
- Create: `docs/examples/button/global-config.vue`
- Create: `docs/examples/config-provider/app.vue`
- Modify: `docs/component/config-provider.md`
- Modify: `docs/component/table.md`
- Modify: `docs/component/form.md`
- Modify: `docs/component/modal.md`
- Modify: `docs/component/drawer.md`
- Modify: `docs/component/page.md`
- Modify: `docs/component/button.md`
- Modify: `.codebuddy/skills/pro-design-components/docs/*.md`
- Modify: `.agents/skills/pro-design-components/docs/*.md`
- Modify: `.codebuddy/skills/pro-design-components/demo/table.md`
- Modify: `.codebuddy/skills/pro-design-components/demo/form.md`
- Modify: `.agents/skills/pro-design-components/demo/table.md`
- Modify: `.agents/skills/pro-design-components/demo/form.md`

---

### Task 1: 添加文档覆盖检查测试

**Files:**
- Create: `play/src/router/__tests__/globalConfigDocs.test.ts`

- [ ] **Step 1: Write the failing test**

Create `play/src/router/__tests__/globalConfigDocs.test.ts`:

```ts
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../../../', import.meta.url))
const resolveRoot = (path: string) => `${root}${path}`

const requiredExamples = [
  'docs/examples/table/global-config.vue',
  'docs/examples/form/global-config.vue',
  'docs/examples/modal/global-config.vue',
  'docs/examples/drawer/global-config.vue',
  'docs/examples/page/global-config.vue',
  'docs/examples/button/global-config.vue',
  'docs/examples/config-provider/app.vue',
]

const requiredComponentDocs = [
  'docs/component/table.md',
  'docs/component/form.md',
  'docs/component/modal.md',
  'docs/component/drawer.md',
  'docs/component/page.md',
  'docs/component/button.md',
]

const skillRoots = [
  '.codebuddy/skills/pro-design-components',
  '.agents/skills/pro-design-components',
]

test('all global config examples exist', () => {
  requiredExamples.forEach((path) => {
    assert.ok(existsSync(resolveRoot(path)), `missing example: ${path}`)
  })
})

test('all related component docs have a global config section', () => {
  requiredComponentDocs.forEach((path) => {
    const source = readFileSync(resolveRoot(path), 'utf8')
    assert.match(source, /## 全局配置/, `missing global config section: ${path}`)
  })
})

test('config provider doc is grouped and has no wrong editErrorDisplay values', () => {
  const source = readFileSync(resolveRoot('docs/component/config-provider.md'), 'utf8')
  assert.match(source, /## 全局配置分组/)
  assert.match(source, /### table/)
  assert.match(source, /### form/)
  assert.match(source, /### modal/)
  assert.match(source, /### drawer/)
  assert.match(source, /### page/)
  assert.match(source, /### app/)
  assert.match(source, /### button/)
  assert.doesNotMatch(source, /'tooltip' \| 'feedback'/)
})

test('skill docs mirror the global config sections', () => {
  skillRoots.forEach((skillRoot) => {
    requiredComponentDocs.forEach((path) => {
      const fileName = path.split('/').pop()!
      const source = readFileSync(resolveRoot(`${skillRoot}/docs/${fileName}`), 'utf8')
      assert.match(source, /## 全局配置/, `missing skill global config section: ${skillRoot}/docs/${fileName}`)
    })
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run:

```bash
pnpm exec tsx --test play/src/router/__tests__/globalConfigDocs.test.ts
```

Expected: FAIL because the new examples and sections do not exist.

- [ ] **Step 3: Commit the failing test**

```bash
git add play/src/router/__tests__/globalConfigDocs.test.ts
git commit -m "test(play): guard global config docs coverage"
```

---

### Task 2: 新增全局配置示例

**Files:**
- Create: `docs/examples/table/global-config.vue`
- Create: `docs/examples/form/global-config.vue`
- Create: `docs/examples/modal/global-config.vue`
- Create: `docs/examples/drawer/global-config.vue`
- Create: `docs/examples/page/global-config.vue`
- Create: `docs/examples/button/global-config.vue`
- Create: `docs/examples/config-provider/app.vue`

- [ ] **Step 1: Create table global config example**

Create `docs/examples/table/global-config.vue`:

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { ProButton, ProConfigProvider, ProTable, type ProTableColumnType } from 'pro-design-vue'

const version = ref(0)
const bordered = ref(true)

const tableConfig = {
  animateRows: true,
  bordered: bordered.value,
  cardBordered: true,
  childrenColumnName: 'children',
  expandRowByClick: false,
  selectRowByClick: true,
  rowKey: 'id',
  cardProps: false,
  size: 'middle' as const,
  columnDrag: true,
  columnResizable: true,
  editErrorDisplay: 'inline' as const,
  expandIconType: 'arrow' as const,
  rowHover: true,
  summaryFixed: true,
  columnEmptyText: '-',
  highlightSelectRow: true,
  options: {
    density: true,
    filter: true,
    fullScreen: true,
    reload: true,
    setting: true,
    search: true,
  },
  pagination: {
    pageSize: 5,
    pageSizeOptions: ['5', '10', '20'],
    fieldNames: {
      current: 'current',
      pageSize: 'pageSize',
    },
  },
}

const columns: ProTableColumnType[] = [
  { title: '姓名', dataIndex: 'name' },
  { title: '年龄', dataIndex: 'age' },
  { title: '状态', dataIndex: 'status' },
]

const dataSource = Array.from({ length: 12 }, (_, index) => ({
  id: index + 1,
  name: ['张三', '李四', '王五'][index % 3],
  age: 18 + index,
  status: index % 2 ? '启用' : '禁用',
}))

const toggleBordered = () => {
  bordered.value = !bordered.value
  version.value += 1
}
</script>

<template>
  <ProConfigProvider :key="version" :table="tableConfig">
    <ProButton type="primary" @click="toggleBordered">
      {{ bordered ? '关闭全局边框' : '开启全局边框' }}
    </ProButton>

    <ProTable
      :columns
      :data-source="dataSource"
      :pagination="{ pageSize: 5 }"
      :tool-bar="false"
      :search="false"
    />
  </ProConfigProvider>
</template>
```

- [ ] **Step 2: Create form global config example**

Create `docs/examples/form/global-config.vue`:

```vue
<script setup lang="ts">
import { ProConfigProvider, ProForm, type ProFormItemType } from 'pro-design-vue'

const formConfig = {
  validateMessages: {},
  requiredMark: true,
  colon: true,
  resetOnSubmit: true,
  labelWidth: 100,
  searchText: '查询',
  resetText: '重置',
  labelAlign: 'right' as const,
  labelCol: { span: 5 },
  wrapperCol: { span: 16 },
}

const items: ProFormItemType[] = [
  { name: 'name', label: '姓名', required: true },
  { name: 'age', label: '年龄' },
]
</script>

<template>
  <ProConfigProvider :form="formConfig">
    <ProForm :items />
  </ProConfigProvider>
</template>
```

- [ ] **Step 3: Create modal global config example**

Create `docs/examples/modal/global-config.vue`:

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { ProButton, ProConfigProvider, ProModal } from 'pro-design-vue'

const open = ref(false)

const modalConfig = {
  draggable: true,
  showFullscreen: true,
}
</script>

<template>
  <ProConfigProvider :modal="modalConfig">
    <ProButton type="primary" @click="open = true">打开全局配置弹窗</ProButton>

    <ProModal v-model:open="open" title="全局配置弹窗">
      右上角显示全屏按钮，弹窗可拖拽。
    </ProModal>
  </ProConfigProvider>
</template>
```

- [ ] **Step 4: Create drawer global config example**

Create `docs/examples/drawer/global-config.vue`:

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { ProButton, ProConfigProvider, ProDrawer } from 'pro-design-vue'

const open = ref(false)

const drawerConfig = {
  showFullscreen: true,
}
</script>

<template>
  <ProConfigProvider :drawer="drawerConfig">
    <ProButton type="primary" @click="open = true">打开全局配置抽屉</ProButton>

    <ProDrawer v-model:open="open" title="全局配置抽屉">
      右上角显示全屏按钮。
    </ProDrawer>
  </ProConfigProvider>
</template>
```

- [ ] **Step 5: Create page global config example**

Create `docs/examples/page/global-config.vue`:

```vue
<script setup lang="ts">
import { ProConfigProvider, ProPage } from 'pro-design-vue'

const pageConfig = {
  contentClass: 'global-page-content',
  pageStyle: { minHeight: '240px' },
  contentStyle: { background: '#fafafa' },
  autoContentHeight: false,
  headerClass: 'global-page-header',
  footerClass: 'global-page-footer',
  heightOffset: 0,
  contentPadding: 16,
}
</script>

<template>
  <ProConfigProvider :page="pageConfig">
    <ProPage title="全局配置页面">
      <template #header>页面头部</template>
      <div>页面内容区域使用全局 page 配置。</div>
      <template #footer>页面底部</template>
    </ProPage>
  </ProConfigProvider>
</template>
```

- [ ] **Step 6: Create button global config example**

Create `docs/examples/button/global-config.vue`:

```vue
<script setup lang="ts">
import { ProButton, ProConfigProvider } from 'pro-design-vue'

const accessCodes = new Set(['user:add'])
</script>

<template>
  <ProConfigProvider :access-codes="accessCodes">
    <ProButton type="primary" access-code="user:add">有权限</ProButton>
    <ProButton access-code="user:delete">无权限</ProButton>
  </ProConfigProvider>
</template>
```

- [ ] **Step 7: Create app config example**

Create `docs/examples/config-provider/app.vue`:

```vue
<script setup lang="ts">
import { message, notification } from 'ant-design-vue'
import { ProButton, ProConfigProvider } from 'pro-design-vue'

const appConfig = {
  message: {
    top: 24,
    duration: 2,
    prefixCls: 'pro-ant-message',
    getContainer: () => document.body,
    transitionName: 'move-up',
    maxCount: 3,
    rtl: false,
  },
  notification: {
    top: 24,
    bottom: 24,
    prefixCls: 'pro-ant-notification',
    getContainer: () => document.body,
    placement: 'topRight' as const,
    maxCount: 3,
    rtl: false,
  },
}

const showMessage = () => {
  message.success('这是一条全局配置的 Message')
}

const showNotification = () => {
  notification.success({
    message: '全局配置通知',
    description: '通知位置、数量和容器由 app.notification 控制。',
  })
}
</script>

<template>
  <ProConfigProvider :app="appConfig">
    <ProButton type="primary" @click="showMessage">显示 Message</ProButton>
    <ProButton @click="showNotification">显示 Notification</ProButton>
  </ProConfigProvider>
</template>
```

- [ ] **Step 8: Commit examples**

```bash
git add docs/examples/table/global-config.vue docs/examples/form/global-config.vue docs/examples/modal/global-config.vue docs/examples/drawer/global-config.vue docs/examples/page/global-config.vue docs/examples/button/global-config.vue docs/examples/config-provider/app.vue
git commit -m "docs: add global config examples"
```

---

### Task 3: 更新官网组件文档

**Files:**
- Modify: `docs/component/config-provider.md`
- Modify: `docs/component/table.md`
- Modify: `docs/component/form.md`
- Modify: `docs/component/modal.md`
- Modify: `docs/component/drawer.md`
- Modify: `docs/component/page.md`
- Modify: `docs/component/button.md`

- [ ] **Step 1: Rewrite config-provider doc**

Replace `docs/component/config-provider.md` with:

```md
---
title: ProConfigProvider 全局化配置
outline: deep
---

# ProConfigProvider 全局化配置

基于 Ant Design Vue `ConfigProvider` 和 `App` 的二次包装。只需要在应用外层包裹一次，内部 Pro 组件会统一读取这里的配置。

## 使用演示

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { RouterView } from 'vue-router'
import { ProConfigProvider } from '@pro-design-vue/components'

const token = ref({ colorPrimary: '#1677ff' })
</script>

<template>
  <ProConfigProvider
    :token
    dark
    pro-prefix-cls="pro1"
    prefix-cls="pro-ant"
    :modal="{ showFullscreen: true, draggable: false }"
    :drawer="{ showFullscreen: true }"
    :form="{ resetOnSubmit: true }"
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
`table.pagination.fieldNames` 会改变 `request` 收到的分页参数名。例如设置 `current: 'pageNum'` 后，请求参数会变成 `pageNum`，示例里使用 `params.current` 的代码就拿不到页码。
:::

## 全局配置分组

### table

`table` 配置会给所有 ProTable 设置默认值。组件 props 显式传入时，以组件 props 为准。

| 参数 | 说明 | 类型 | 默认值 |
| --- | ---- | --- | --- |
| animateRows | 行变化动画 | `boolean` | - |
| bordered | 表格边框 | `boolean` | - |
| cardBordered | 卡片边框 | `Bordered` | - |
| childrenColumnName | 树形数据子节点字段名 | `string` | - |
| expandRowByClick | 点击行展开 | `boolean` | - |
| selectRowByClick | 点击行选择 | `boolean` | - |
| rowKey | 默认行 key | `string` | `id` |
| cardProps | 卡片容器 | `boolean` | - |
| size | 表格尺寸 | `DensitySize` | - |
| columnDrag | 列拖拽 | `boolean` | - |
| columnResizable | 列宽调整 | `boolean` | - |
| editErrorDisplay | 编辑错误展示方式 | `'inline' \| 'focused'` | `inline` |
| expandIconType | 展开图标类型 | `ExpandIconType` | - |
| rowHover | 行 hover 高亮 | `boolean` | - |
| summaryFixed | 汇总行固定 | `boolean` | - |
| columnEmptyText | 空单元格文本 | `string` | - |
| highlightSelectRow | 选中行高亮 | `boolean` | - |
| options | 工具栏配置 | `OptionConfig \| false` | - |
| pagination | 分页配置 | `TablePaginationConfig` | - |

详细示例见 [ProTable 全局配置](./table.md#全局配置)。

### form

`form` 配置适用于 ProForm、ProQueryFilter、ProModalForm、ProDrawerForm、ProStepsForm 中使用的表单字段。

| 参数 | 说明 | 类型 | 默认值 |
| --- | ---- | --- | --- |
| validateMessages | 校验提示文案 | `ValidateMessages` | - |
| requiredMark | 必填标记 | `boolean \| 'optional'` | - |
| colon | label 后是否显示冒号 | `boolean` | - |
| resetOnSubmit | 提交后是否重置 | `boolean` | - |
| labelWidth | label 宽度 | `number \| 'auto'` | `80` |
| searchText | 查询按钮文案 | `string` | 国际化文案 |
| resetText | 重置按钮文案 | `string` | 国际化文案 |
| labelAlign | label 对齐 | `FormLabelAlign` | - |
| labelCol | label 栅格 | `ColProps` | - |
| wrapperCol | 内容栅格 | `ColProps` | - |

详细示例见 [ProForm 全局配置](./form.md#全局配置)。

### modal

| 参数 | 说明 | 类型 |
| --- | ---- | --- |
| draggable | 弹窗是否可拖拽 | `boolean` |
| showFullscreen | 是否显示全屏按钮 | `boolean` |

### drawer

| 参数 | 说明 | 类型 |
| --- | ---- | --- |
| showFullscreen | 是否显示全屏按钮 | `boolean` |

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

### app

`app` 配置控制全局 Message 和 Notification。

| 分组 | 参数 | 说明 |
| --- | ---- | --- |
| message | top / duration / prefixCls / getContainer / transitionName / maxCount / rtl | 全局消息配置 |
| notification | top / bottom / prefixCls / getContainer / placement / maxCount / rtl | 全局通知配置 |

:::example-block src="../examples/config-provider/app.vue" title="Message 和 Notification 全局配置"

### button

按钮没有独立配置分组，通过顶层 `accessCodes` 控制权限。

| 参数 | 说明 | 类型 |
| --- | ---- | --- |
| accessCodes | 权限码集合 | `Set<string>` |

:::example-block src="../examples/button/global-config.vue" title="按钮权限码全局配置"

## Props

| 参数 | 说明 | 类型 | 默认值 |
| --- | ---- | --- | --- |
| intl | Pro 组件国际化配置 | `IntlType` | - |
| proPrefixCls | Pro 组件样式前缀 | `string` | `pro` |
| contentOffsetTop | 内容区域顶部偏移 | `number` | - |
| dark | 暗黑模式 | `boolean` | - |
| token | 主题 token | `Partial<AliasToken>` | - |
| accessCodes | 权限码集合 | `Set<string>` | - |
| compact | 紧凑模式 | `boolean` | - |
| prefixCls | Ant Design Vue 样式前缀 | `string` | `ant` |
| locale | 语言包 | `object` | - |
| theme | 主题配置 | `Theme` | - |
| componentSize | 组件尺寸 | `'small' \| 'middle' \| 'large'` | - |

其余 Ant Design Vue `ConfigProvider` props 继续透传。
```

- [ ] **Step 2: Append global config sections to component docs**

Append the following sections to the end of each target component doc.

`docs/component/table.md`:

```md
## 全局配置

ProTable 的常用配置可以通过 `ProConfigProvider` 的 `table` 字段统一设置。组件上显式传入的 props 优先级更高。

:::example-block src="../examples/table/global-config.vue" title="表格全局配置"

| 配置 | 作用 |
| --- | --- |
| bordered | 全局表格边框 |
| bordered / cardBordered | 表格与卡片边框 |
| rowKey | 默认行 key |
| columnDrag / columnResizable | 列拖拽与列宽调整 |
| options | 工具栏按钮配置 |
| pagination.fieldNames | 修改 request 收到的分页参数名 |

完整字段请参考 [ProConfigProvider 全局化配置](./config-provider.md#table)。
```

`docs/component/form.md`:

```md
## 全局配置

ProForm 的标签、按钮文案、校验提示可以通过 `ProConfigProvider` 的 `form` 字段统一设置。

:::example-block src="../examples/form/global-config.vue" title="表单全局配置"

| 配置 | 作用 |
| --- | --- |
| labelWidth / labelAlign / labelCol / wrapperCol | 标签和栅格布局 |
| requiredMark / colon | 必填标记与冒号 |
| resetOnSubmit | 提交后是否重置 |
| searchText / resetText | 查询、重置按钮文案 |
| validateMessages | 校验提示文案 |

完整字段请参考 [ProConfigProvider 全局化配置](./config-provider.md#form)。
```

`docs/component/modal.md`:

```md
## 全局配置

ProModal 可以通过 `ProConfigProvider` 的 `modal` 字段统一开启拖拽和全屏按钮。

:::example-block src="../examples/modal/global-config.vue" title="弹窗全局配置"

完整字段请参考 [ProConfigProvider 全局化配置](./config-provider.md#modal)。
```

`docs/component/drawer.md`:

```md
## 全局配置

ProDrawer 可以通过 `ProConfigProvider` 的 `drawer` 字段统一开启全屏按钮。

:::example-block src="../examples/drawer/global-config.vue" title="抽屉全局配置"

完整字段请参考 [ProConfigProvider 全局化配置](./config-provider.md#drawer)。
```

`docs/component/page.md`:

```md
## 全局配置

ProPage 的样式、class 和高度计算可以通过 `ProConfigProvider` 的 `page` 字段统一设置。

:::example-block src="../examples/page/global-config.vue" title="页面容器全局配置"

完整字段请参考 [ProConfigProvider 全局化配置](./config-provider.md#page)。
```

`docs/component/button.md`:

```md
## 全局配置

ProButton 没有独立配置分组，通过顶层 `accessCodes` 控制按钮权限。

:::example-block src="../examples/button/global-config.vue" title="按钮权限码全局配置"

完整字段请参考 [ProConfigProvider 全局化配置](./config-provider.md#button)。
```

- [ ] **Step 3: Commit docs**

```bash
git add docs/component/config-provider.md docs/component/table.md docs/component/form.md docs/component/modal.md docs/component/drawer.md docs/component/page.md docs/component/button.md
git commit -m "docs: document global config for components"
```

---

### Task 4: 同步 skill 文档

**Files:**
- Modify: `.codebuddy/skills/pro-design-components/docs/config-provider.md`
- Modify: `.codebuddy/skills/pro-design-components/docs/table.md`
- Modify: `.codebuddy/skills/pro-design-components/docs/form.md`
- Modify: `.codebuddy/skills/pro-design-components/docs/modal.md`
- Modify: `.codebuddy/skills/pro-design-components/docs/drawer.md`
- Modify: `.codebuddy/skills/pro-design-components/docs/page.md`
- Modify: `.codebuddy/skills/pro-design-components/docs/button.md`
- Modify: `.agents/skills/pro-design-components/docs/config-provider.md`
- Modify: `.agents/skills/pro-design-components/docs/table.md`
- Modify: `.agents/skills/pro-design-components/docs/form.md`
- Modify: `.agents/skills/pro-design-components/docs/modal.md`
- Modify: `.agents/skills/pro-design-components/docs/drawer.md`
- Modify: `.agents/skills/pro-design-components/docs/page.md`
- Modify: `.agents/skills/pro-design-components/docs/button.md`
- Modify: `.codebuddy/skills/pro-design-components/demo/table.md`
- Modify: `.codebuddy/skills/pro-design-components/demo/form.md`
- Modify: `.agents/skills/pro-design-components/demo/table.md`
- Modify: `.agents/skills/pro-design-components/demo/form.md`

- [ ] **Step 1: Add global config sections to skill component docs**

For each pair under `.codebuddy/skills/pro-design-components/docs/` and `.agents/skills/pro-design-components/docs/`, append this matching section to the same-named file:

`config-provider.md`:

```md
## 全局配置

ProConfigProvider 按组件分组提供全局配置：table、form、modal、drawer、page、app。按钮通过顶层 `accessCodes` 控制权限。

配置字段以 `packages/components/config-provider/src/typing.ts` 为准。完整说明见官网文档 `docs/component/config-provider.md`。
```

`table.md`:

```md
## 全局配置

ProTable 可通过 `ProConfigProvider.table` 统一配置边框、行 key、列拖拽、列宽调整、工具栏和分页。组件 props 优先级更高。

注意 `pagination.fieldNames` 会改变 `request` 收到的分页参数名。完整说明见 `docs/component/config-provider.md#table`。
```

`form.md`:

```md
## 全局配置

ProForm 可通过 `ProConfigProvider.form` 统一配置 label、按钮文案、校验文案和提交行为。完整说明见 `docs/component/config-provider.md#form`。
```

`modal.md`:

```md
## 全局配置

ProModal 可通过 `ProConfigProvider.modal` 统一配置拖拽和全屏按钮。完整说明见 `docs/component/config-provider.md#modal`。
```

`drawer.md`:

```md
## 全局配置

ProDrawer 可通过 `ProConfigProvider.drawer` 统一配置全屏按钮。完整说明见 `docs/component/config-provider.md#drawer`。
```

`page.md`:

```md
## 全局配置

ProPage 可通过 `ProConfigProvider.page` 统一样式、class 和高度计算。完整说明见 `docs/component/config-provider.md#page`。
```

`button.md`:

```md
## 全局配置

ProButton 通过 `ProConfigProvider.accessCodes` 控制权限码。完整说明见 `docs/component/config-provider.md#button`。
```

- [ ] **Step 2: Add global config snippets to skill demo docs**

Append to both `.codebuddy/skills/pro-design-components/demo/table.md` and `.agents/skills/pro-design-components/demo/table.md`:

```md
## 表格全局配置

```vue
<script setup lang="ts">
import { ProConfigProvider, ProTable } from 'pro-design-vue'

const tableConfig = {
  bordered: true,
  rowKey: 'id',
  columnDrag: true,
  columnResizable: true,
  pagination: {
    pageSize: 10,
  },
}
</script>

<template>
  <ProConfigProvider :table="tableConfig">
    <ProTable :columns :data-source="dataSource" />
  </ProConfigProvider>
</template>
```

注意：`pagination.fieldNames` 会改变 `request` 收到的分页参数名。
```

Append to both `.codebuddy/skills/pro-design-components/demo/form.md` and `.agents/skills/pro-design-components/demo/form.md`:

```md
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
    <ProForm :items="items" />
  </ProConfigProvider>
</template>
```
```

- [ ] **Step 3: Commit skill docs**

```bash
git add .codebuddy/skills/pro-design-components .agents/skills/pro-design-components
git commit -m "docs: sync global config skill docs"
```

---

### Task 5: Full verification

**Files:**
- No source changes expected.

- [ ] **Step 1: Run the coverage test**

```bash
pnpm exec tsx --test play/src/router/__tests__/globalConfigDocs.test.ts
```

Expected: PASS with 4 tests.

- [ ] **Step 2: Run project checks**

```bash
pnpm typecheck && pnpm lint && pnpm test:unit && pnpm docs:build
```

Expected: PASS.

- [ ] **Step 3: Start play and smoke test new examples**

```bash
pnpm dev
```

Open:

```text
http://127.0.0.1:3000/components/table/global-config
http://127.0.0.1:3000/components/form/global-config
http://127.0.0.1:3000/components/button/global-config
http://127.0.0.1:3000/components/config-provider/app
```

Expected: all pages render without console errors.

- [ ] **Step 4: Commit verification fixes**

If verification required source changes, commit them separately:

```bash
git add -A
git commit -m "fix(docs): correct global config documentation issues"
```

If no fixes were needed, do not create an empty commit.
