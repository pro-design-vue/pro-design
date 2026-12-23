---
title: TSX / JSX 使用指南
outline: deep
---

<vp-script setup>
import PdTsxBasic from '../../examples/tsx/basic.vue'
import PdTsxJsx from '../../examples/tsx/jsx.vue'
import PdTsxHVsTsx from '../../examples/tsx/h-vs-tsx.vue'
</vp-script>

# TSX / JSX 使用指南

Pro Design Vue 的表格列 `title`、`customRender` 等配置接收渲染函数并返回 VNode，除了用 `h()` 手写渲染函数，也可以用 JSX / TSX 编写，写法更贴近模板、在嵌套层级较深时更易读。

本页说明如何安装 Vite 插件、`<script setup>` 的 `lang` 取值，以及在 `.vue` 与独立 `.tsx` 文件中编写 JSX / TSX 的具体方式。

## 安装 Vite 插件

JSX / TSX 需要 [`@vitejs/plugin-vue-jsx`](https://github.com/vuejs/core/tree/main/packages/plugin-vue-jsx)（底层使用 `@vue/babel-plugin-jsx`）转译，仅安装 `@vitejs/plugin-vue` 无法解析 JSX 语法。

```bash
pnpm add -D @vitejs/plugin-vue-jsx
```

在 `vite.config.ts` 中注册插件：

```ts
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueJsx from '@vitejs/plugin-vue-jsx'

export default defineConfig({
  plugins: [vue(), vueJsx()],
})
```

TypeScript 项目建议 `tsconfig.json` 中保持 `"jsx": "preserve"`，由 Vite 插件负责转译：

```json
{
  "compilerOptions": {
    "jsx": "preserve"
  }
}
```

::: tip 文档站已内置
本文档站已在 `docs/.vitepress/config/vite.ts` 中启用 `vueJsx()`，因此本站所有示例（包括下方示例）都可直接使用 JSX / TSX，无需额外配置。
:::

## `lang` 取值

在 Vue 单文件组件（SFC）中，JSX / TSX 必须放在 `lang="tsx"` 或 `lang="jsx"` 的 `<script>` 块中；`lang="ts"` / `lang="js"` 下写 JSX 会编译报错。

| `lang` 取值 | 含义 | 类型检查 | 适用场景 |
| --- | --- | --- | --- |
| 不写（默认） | `<script setup>` + `<template>` | 模板有类型推导 | 常规组件，优先推荐 |
| `tsx` | TypeScript + JSX | 有 TS 类型与补全 | TS 项目，用 JSX 写列配置、渲染函数 |
| `jsx` | JavaScript + JSX | 无类型检查 | 纯 JS 项目，用 JSX 写列配置 |
| `ts` | TypeScript + `<template>` | 有 TS 类型 | TS 项目，用模板写 UI |
| `js` | JavaScript + `<template>` | 无类型检查 | JS 项目，用模板写 UI |

`<script setup lang="tsx">` 仍可保留 `<template>`：JSX 用于 script 中的渲染函数，`<template>` 继续按模板编译，两者可以共存。

## 在 `.vue` 的列配置中使用 TSX

在 `<script setup lang="tsx">` 中，`title` 与 `customRender` 可直接返回 JSX 元素，同时享受 `ProTableColumnType[]` 的类型推导。事件绑定用 `onClick`，样式用对象，条件渲染用三元表达式，列表用 `.map()`。

::::demo TypeScript 项目推荐 `<script setup lang="tsx">`，表头、状态标签、条件样式与操作按钮均可直接写 TSX。

tsx/basic

::::

## 纯 JS 项目使用 `lang="jsx"`

未启用 TypeScript 的项目把 `lang` 改为 `jsx` 即可，去掉类型标注后其余写法与 TSX 完全一致。

::::demo 纯 JS 项目使用 `<script setup lang="jsx">`，无需类型标注。

tsx/jsx

::::

## 与 `h()` 渲染函数等价

`title` 和 `customRender` 返回的是 VNode，`h()` 与 JSX / TSX 的编译产物等价，可以在同一份列配置中混用：简单内容用 `h()` 更精简，嵌套较深或条件分支较多时 TSX 更清晰。

::: tip 注意
用 `h()` 给组件传插槽时，插槽对象必须作为**第三个参数**传入，即 `h(Comp, null, { default: () => [...] })`。若写成 `h(Comp, { default: ... })`，两个参数形式会把 `default` 当作普通 prop，组件取不到 `slots.default`，内容不会渲染；而 TSX 编译 `<Comp>...</Comp>` 时会自动使用三参数形式，这也是 TSX 更不易出错的原因之一。
:::

```ts
// h() 写法：插槽需作为第三个参数传入（等价于 TSX 的 <Space>...</Space>）
customRender: ({ text }) =>
  h(
    Space,
    null,
    {
      default: () => [
        h(Tag, { color: text === 'online' ? 'success' : 'default' }, () =>
          text === 'online' ? '在线' : '离线',
        ),
      ],
    },
  )

// 等价的 TSX 写法
customRender: ({ text }) => (
  <Space>
    <Tag color={text === 'online' ? 'success' : 'default'}>
      {text === 'online' ? '在线' : '离线'}
    </Tag>
  </Space>
)
```

::::demo 同一表格中混用 `h()` 与 TSX，两列渲染结果完全等价。

tsx/h-vs-tsx

::::

## 模板语法与 JSX 对照

```vue
<!-- Vue 模板 -->
<span
  class="active"
  :class="{ selected }"
  :style="{ color: 'red' }"
  @click="onClick"
  v-if="visible"
>
  {{ text }}
</span>
<span v-for="item in list" :key="item.id">{{ item.name }}</span>
<input v-model:value="val" />
<slot />
```

```tsx
// 等价的 TSX
{visible ? (
  <span
    class="active"
    class={{ selected }}
    style={{ color: 'red' }}
    onClick={onClick}
  >
    {text}
  </span>
) : null}
{list.map((item) => <span key={item.id}>{item.name}</span>)}
<input value={val.value} onUpdate:value={(v) => (val.value = v)} />
{slots.default?.()}
```

| 模板语法 | JSX / TSX 写法 |
| --- | --- |
| `v-if` | 三元表达式 |
| `v-for` | `.map()` |
| `@click` | `onClick` |
| `:style` / `:class` | 对象形式的 `style` / `class` 属性，见上方示例 |
| `v-model:value` | `value` + `onUpdate:value` |
| `<slot />` | `slots.default?.()` |

## 在独立 `.tsx` 文件中编写

需要复用渲染逻辑时，可以把渲染函数或组件提取到独立的 `.tsx` / `.jsx` 文件，同样由 `vueJsx()` 插件处理。

```tsx
// src/components/StatusTag.tsx
import { defineComponent } from 'vue'
import { Tag } from 'ant-design-vue'

export const StatusTag = defineComponent({
  props: {
    status: { type: String, required: true },
  },
  setup(props) {
    return () =>
      props.status === 'online' ? (
        <Tag color="success">在线</Tag>
      ) : (
        <Tag color="default">离线</Tag>
      )
  },
})
```

在列配置中直接引用：

```ts
import { StatusTag } from '@/components/StatusTag'

const columns: ProTableColumnType[] = [
  {
    title: '状态',
    dataIndex: 'status',
    customRender: ({ text }) => <StatusTag status={text} />,
  },
]
```

## 相关文档

- [ProTable - 自定义表头/单元格](/component/table#自定义表头单元格)：`title`、`customRender` 与插槽的选型说明。
- [ProTable - 可编辑表格](/component/table-editable)：`editable.component` 自定义编辑组件的 props 契约，用 TSX 编写自定义编辑器时同样适用。
