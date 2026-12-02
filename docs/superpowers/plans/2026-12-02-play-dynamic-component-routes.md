# Play Dynamic Component Routes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 改造 play 应用，使其根据 `docs/examples` 自动生成所有组件与示例路由，并自动生成左侧导航菜单。

**Architecture:** 以 `docs/examples/<component>/<example>.vue` 为唯一数据源，使用 Vite `import.meta.glob` 扫描示例模块；纯函数负责路径解析、标题转换和元数据结构化；Vue Router 使用生成的元数据创建路由，`App.vue` 和 `ComponentMenu.vue` 使用同一份元数据渲染布局与导航。

**Tech Stack:** Vue 3、Vue Router、Vite `import.meta.glob`、TypeScript、Node test runner、Playwright 验证。

---

## File Structure

- Create: `play/src/router/exampleMeta.ts`
- Create: `play/src/router/__tests__/exampleMeta.test.ts`
- Create: `play/src/router/componentRoutes.ts`
- Create: `play/src/components/ExampleRenderer.vue`
- Create: `play/src/components/ComponentMenu.vue`
- Create: `play/src/views/ComponentHomeView.vue`
- Create: `play/src/views/ExampleView.vue`
- Create: `play/src/views/NotFoundView.vue`
- Modify: `play/src/router/index.ts`
- Modify: `play/src/App.vue`
- Modify: `play/vite.config.ts`
- Modify: `package.json`
- Delete: `play/src/views/HomeView.vue`
- Delete: `play/src/views/FormPlayground.vue`
- Delete: `play/src/views/HomeView copy.vue`
- Delete: `play/src/views/PerfOverlay.vue`

---

### Task 1: 添加示例元数据纯函数与测试

**Files:**
- Create: `play/src/router/__tests__/exampleMeta.test.ts`
- Create: `play/src/router/exampleMeta.ts`
- Modify: `package.json`

- [ ] **Step 1: Write the failing test**

Create `play/src/router/__tests__/exampleMeta.test.ts`:

```ts
import assert from 'node:assert/strict'
import test from 'node:test'

import { buildComponentMeta, humanizeKey, parseExamplePath } from '../exampleMeta'

test('humanizeKey converts kebab and camel case keys', () => {
  assert.equal(humanizeKey('basic'), 'Basic')
  assert.equal(humanizeKey('custom-style'), 'Custom Style')
  assert.equal(humanizeKey('editableDependencies'), 'Editable Dependencies')
})

test('parseExamplePath parses docs example paths', () => {
  assert.deepEqual(parseExamplePath('/docs/examples/table/search.vue'), {
    component: 'table',
    example: 'search',
  })
})

test('parseExamplePath ignores invalid paths', () => {
  assert.equal(parseExamplePath('/docs/examples/table/search.ts'), null)
  assert.equal(parseExamplePath('/docs/examples/search.vue'), null)
  assert.equal(parseExamplePath('/docs/examples/.hidden/basic.vue'), null)
})

test('buildComponentMeta groups examples by component and applies title map', () => {
  const modules: Record<string, () => Promise<unknown>> = {
    '/docs/examples/table/basic.vue': async () => ({}),
    '/docs/examples/table/search.vue': async () => ({}),
    '/docs/examples/button/demo.vue': async () => ({}),
    '/docs/examples/table/readme.md': async () => ({}),
  }

  const result = buildComponentMeta(modules, {
    table: 'ProTable 高级表格',
  })

  assert.deepEqual(
    result.map((component) => component.key),
    ['button', 'table'],
  )
  assert.equal(result[1]?.title, 'ProTable 高级表格')
  assert.deepEqual(
    result[1]?.examples.map((example) => example.key),
    ['basic', 'search'],
  )
  assert.equal(typeof result[0]?.examples[0]?.loader, 'function')
})
```

- [ ] **Step 2: Run test to verify it fails**

Run:

```bash
pnpm exec tsx --test play/src/router/__tests__/exampleMeta.test.ts
```

Expected: FAIL with `Cannot find module '../exampleMeta'`.

- [ ] **Step 3: Write minimal implementation**

Create `play/src/router/exampleMeta.ts`:

```ts
export interface PlayExampleMeta {
  key: string
  title: string
  loader: () => Promise<unknown>
}

export interface PlayComponentMeta {
  key: string
  title: string
  examples: PlayExampleMeta[]
}

const examplePathPattern = /\/examples\/([^/]+)\/([^/]+)\.vue$/

export function humanizeKey(key: string): string {
  const spaced = key
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  return spaced ? spaced.charAt(0).toUpperCase() + spaced.slice(1) : key
}

export function parseExamplePath(path: string): { component: string; example: string } | null {
  const match = path.match(examplePathPattern)
  if (!match) return null

  const component = match[1]
  const example = match[2]
  if (!component || !example || component.startsWith('.') || example.startsWith('.')) {
    return null
  }

  return { component, example }
}

export function buildComponentMeta(
  modules: Record<string, () => Promise<unknown>>,
  titleMap: Record<string, string> = {},
): PlayComponentMeta[] {
  const components = new Map<string, PlayComponentMeta>()

  Object.entries(modules).forEach(([path, loader]) => {
    const parsed = parseExamplePath(path)
    if (!parsed) return

    const example: PlayExampleMeta = {
      key: parsed.example,
      title: humanizeKey(parsed.example),
      loader,
    }

    const existing = components.get(parsed.component)
    if (existing) {
      existing.examples.push(example)
      return
    }

    components.set(parsed.component, {
      key: parsed.component,
      title: titleMap[parsed.component] ?? humanizeKey(parsed.component),
      examples: [example],
    })
  })

  return Array.from(components.values())
    .sort((a, b) => a.key.localeCompare(b.key))
    .map((component) => ({
      ...component,
      examples: [...component.examples].sort((a, b) => a.key.localeCompare(b.key)),
    }))
}
```

Modify root `package.json` test script:

```json
"test:unit": "tsx --test packages/utils/__tests__/*.test.ts packages/components/table/__tests__/*.test.ts packages/components/form/__tests__/*.test.ts play/src/router/__tests__/*.test.ts"
```

- [ ] **Step 4: Run test to verify it passes**

Run:

```bash
pnpm exec tsx --test play/src/router/__tests__/exampleMeta.test.ts
```

Expected: PASS with 4 tests.

- [ ] **Step 5: Commit**

```bash
git add play/src/router/exampleMeta.ts play/src/router/__tests__/exampleMeta.test.ts package.json
git commit -m "feat(play): add example metadata utilities"
```

---

### Task 2: 添加动态路由元数据与页面组件

**Files:**
- Create: `play/src/router/componentRoutes.ts`
- Create: `play/src/components/ExampleRenderer.vue`
- Create: `play/src/components/ComponentMenu.vue`
- Create: `play/src/views/ComponentHomeView.vue`
- Create: `play/src/views/ExampleView.vue`
- Create: `play/src/views/NotFoundView.vue`

- [ ] **Step 1: Create componentRoutes**

Create `play/src/router/componentRoutes.ts`:

```ts
import type { RouteRecordRaw } from 'vue-router'

import ComponentHomeView from '../views/ComponentHomeView.vue'
import ExampleView from '../views/ExampleView.vue'
import { buildComponentMeta } from './exampleMeta'

const componentTitleMap: Record<string, string> = {
  button: 'ProButton 按钮',
  clipboard: 'ProClipboard 复制',
  counter: 'ProCounter 数字动画',
  cropper: 'ProCropper 图片裁剪',
  drawer: 'ProDrawer 抽屉',
  form: 'ProForm 高级表单',
  icon: 'ProIcon 图标',
  layout: 'ProLayout 高级布局',
  loading: 'ProLoading 加载中',
  'modal-form': 'ProModalForm 浮层表单',
  modal: 'ProModal 对话框',
  page: 'ProPage 页面容器',
  'query-filter': 'ProQueryFilter 筛选表单',
  spinner: 'ProSpinner 加载动画',
  'steps-form': 'ProStepsForm 分步表单',
  table: 'ProTable 高级表格',
}

const exampleModules = import.meta.glob('../../../docs/examples/**/*.vue')

export const componentMenu = buildComponentMeta(
  exampleModules as Record<string, () => Promise<unknown>>,
  componentTitleMap,
)

export const firstComponentPath = componentMenu[0]
  ? `/components/${componentMenu[0].key}`
  : '/components'

export function createComponentRoutes(): RouteRecordRaw[] {
  return componentMenu.flatMap((component) => {
    const routes: RouteRecordRaw[] = [
      {
        path: `/components/${component.key}`,
        name: `component-${component.key}`,
        component: ComponentHomeView,
        meta: {
          componentKey: component.key,
          title: component.title,
        },
      },
    ]

    component.examples.forEach((example) => {
      routes.push({
        path: `/components/${component.key}/${example.key}`,
        name: `example-${component.key}-${example.key}`,
        component: ExampleView,
        meta: {
          componentKey: component.key,
          exampleKey: example.key,
          title: example.title,
        },
      })
    })

    return routes
  })
}
```

- [ ] **Step 2: Create ExampleRenderer**

Create `play/src/components/ExampleRenderer.vue`:

```vue
<script setup lang="ts">
import { computed, defineAsyncComponent, defineComponent, h } from 'vue'

const props = defineProps<{
  loader: () => Promise<unknown>
}>()

const Loading = defineComponent({
  setup: () => () => h('div', { class: 'example-status' }, '示例加载中...'),
})

const ErrorState = defineComponent({
  setup: () => () => h('div', { class: 'example-status example-status--error' }, '示例加载失败'),
})

const AsyncExample = computed(() =>
  defineAsyncComponent({
    loader: () => props.loader() as Promise<any>,
    loadingComponent: Loading,
    errorComponent: ErrorState,
    delay: 0,
  }),
)
</script>

<template>
  <component :is="AsyncExample" />
</template>

<style scoped>
.example-status {
  padding: 24px;
  color: #666;
}

.example-status--error {
  color: #d4380d;
}
</style>
```

- [ ] **Step 3: Create ComponentHomeView**

Create `play/src/views/ComponentHomeView.vue`:

```vue
<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'

import ExampleRenderer from '../components/ExampleRenderer.vue'
import { componentMenu } from '../router/componentRoutes'

const route = useRoute()

const component = computed(() =>
  componentMenu.find((item) => item.key === route.params.component),
)

const firstExample = computed(() => component.value?.examples[0])
</script>

<template>
  <section v-if="component" class="component-home">
    <header class="component-home__header">
      <h1>{{ component.title }}</h1>
      <p>共 {{ component.examples.length }} 个示例</p>
    </header>

    <nav v-if="component.examples.length" class="component-home__links">
      <RouterLink
        v-for="example in component.examples"
        :key="example.key"
        :to="`/components/${component.key}/${example.key}`"
      >
        {{ example.title }}
      </RouterLink>
    </nav>

    <ExampleRenderer
      v-if="firstExample"
      :key="`${component.key}-${firstExample.key}`"
      :loader="firstExample.loader"
    />
    <p v-else>该组件暂无示例。</p>
  </section>

  <section v-else class="empty-state">组件不存在或暂无示例。</section>
</template>

<style scoped>
.component-home {
  padding: 24px;
}

.component-home__header {
  margin-bottom: 16px;
}

.component-home__header h1 {
  margin: 0 0 8px;
  font-size: 24px;
}

.component-home__header p {
  margin: 0;
  color: #666;
}

.component-home__links {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 20px;
}

.component-home__links a {
  padding: 6px 12px;
  background: #f5f5f5;
  border-radius: 4px;
}

.empty-state {
  padding: 24px;
  color: #999;
}
</style>
```

- [ ] **Step 4: Create ExampleView**

Create `play/src/views/ExampleView.vue`:

```vue
<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'

import ExampleRenderer from '../components/ExampleRenderer.vue'
import { componentMenu } from '../router/componentRoutes'

const route = useRoute()

const component = computed(() =>
  componentMenu.find((item) => item.key === route.params.component),
)

const example = computed(() =>
  component.value?.examples.find((item) => item.key === route.params.example),
)
</script>

<template>
  <section v-if="example" class="example-view">
    <header class="example-view__header">
      <h1>{{ component?.title }} / {{ example.title }}</h1>
      <RouterLink :to="`/components/${component?.key}`">返回组件</RouterLink>
    </header>

    <ExampleRenderer
      :key="`${component?.key}-${example.key}`"
      :loader="example.loader"
    />
  </section>

  <section v-else class="empty-state">示例不存在。</section>
</template>

<style scoped>
.example-view {
  padding: 24px;
}

.example-view__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.example-view__header h1 {
  margin: 0;
  font-size: 20px;
}

.empty-state {
  padding: 24px;
  color: #999;
}
</style>
```

- [ ] **Step 5: Create NotFoundView**

Create `play/src/views/NotFoundView.vue`:

```vue
<template>
  <section class="not-found">
    <h1>404</h1>
    <p>当前路由不存在。</p>
    <RouterLink to="/">返回组件列表</RouterLink>
  </section>
</template>

<style scoped>
.not-found {
  padding: 48px 24px;
  text-align: center;
}
</style>
```

- [ ] **Step 6: Create ComponentMenu**

Create `play/src/components/ComponentMenu.vue`:

```vue
<script setup lang="ts">
import { componentMenu } from '../router/componentRoutes'
</script>

<template>
  <aside class="play-menu">
    <RouterLink class="play-menu__brand" to="/">组件示例</RouterLink>

    <div v-for="component in componentMenu" :key="component.key" class="play-menu__group">
      <div class="play-menu__title">{{ component.title }}</div>

      <RouterLink
        v-for="example in component.examples"
        :key="example.key"
        class="play-menu__link"
        :to="`/components/${component.key}/${example.key}`"
      >
        {{ example.title }}
      </RouterLink>
    </div>
  </aside>
</template>

<style scoped>
.play-menu {
  width: 240px;
  height: 100vh;
  padding: 16px 12px;
  overflow-y: auto;
  background: #fafafa;
  border-right: 1px solid #f0f0f0;
}

.play-menu__brand {
  display: block;
  margin-bottom: 16px;
  font-size: 16px;
  font-weight: 600;
}

.play-menu__group {
  margin-bottom: 16px;
}

.play-menu__title {
  padding: 4px 8px;
  font-size: 12px;
  font-weight: 600;
  color: #999;
}

.play-menu__link {
  display: block;
  padding: 6px 8px;
  color: #333;
  border-radius: 4px;
}

.play-menu__link.router-link-active {
  color: #1677ff;
  background: #e6f4ff;
}
</style>
```

- [ ] **Step 7: Verify typecheck for new files**

Run:

```bash
pnpm typecheck
```

Expected: PASS. If errors mention missing files in Task 3, continue to Task 3 before re-running.

- [ ] **Step 8: Commit**

```bash
git add play/src/router/componentRoutes.ts play/src/components/ExampleRenderer.vue play/src/components/ComponentMenu.vue play/src/views/ComponentHomeView.vue play/src/views/ExampleView.vue play/src/views/NotFoundView.vue
git commit -m "feat(play): add dynamic component route views"
```

---

### Task 3: 接入路由、布局与 Vite alias

**Files:**
- Modify: `play/src/router/index.ts`
- Modify: `play/src/App.vue`
- Modify: `play/vite.config.ts`
- Delete: `play/src/views/HomeView.vue`
- Delete: `play/src/views/FormPlayground.vue`
- Delete: `play/src/views/HomeView copy.vue`
- Delete: `play/src/views/PerfOverlay.vue`

- [ ] **Step 1: Replace router config**

Replace `play/src/router/index.ts` with:

```ts
/*
 * @Author: shen
 * @Date: 2025-07-17 10:11:59
 * @LastEditors: shen
 * @LastEditTime: 2026-12-02 00:00:00
 * @Description:
 */
import { createRouter, createWebHistory } from 'vue-router'

import ComponentHomeView from '../views/ComponentHomeView.vue'
import NotFoundView from '../views/NotFoundView.vue'
import { createComponentRoutes, firstComponentPath } from './componentRoutes'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      redirect: firstComponentPath,
    },
    {
      path: '/components',
      name: 'components',
      component: ComponentHomeView,
    },
    ...createComponentRoutes(),
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: NotFoundView,
    },
  ],
})

export default router
```

- [ ] **Step 2: Replace App shell**

Replace `play/src/App.vue` with:

```vue
<!--
 * @Author: shen
 * @Date: 2025-07-17 10:11:59
 * @LastEditors: shen
 * @LastEditTime: 2026-12-02 00:00:00
 * @Description:
-->
<script setup lang="ts">
import { ref } from 'vue'
import { RouterView } from 'vue-router'
import { ProButton, ProConfigProvider } from '@pro-design-vue/components'

import ComponentMenu from './components/ComponentMenu.vue'

const token = ref({})
const dark = ref(false)

const handlePrimaryColor = () => {
  token.value = {
    colorPrimary: 'red',
  }
}

const handleDefaultColor = () => {
  token.value = {
    colorPrimary: '#006be6',
  }
}

const handleDark = () => {
  dark.value = !dark.value
}
</script>

<template>
  <ProConfigProvider
    :dark
    :token
    pro-prefix-cls="pro1"
    prefix-cls="pro-ant"
    :access-codes="new Set(['admin', 'user'])"
    :modal="{
      showFullscreen: true,
      draggable: false,
    }"
    :drawer="{
      showFullscreen: true,
    }"
    :table="{
      cardProps: false,
      columnResizable: true,
      columnDrag: true,
      options: {
        fullScreen: false,
      },
      pagination: {
        pageSize: 25,
        pageSizeOptions: ['5', '10', '25', '50'],
        fieldNames: {
          current: 'pageNum',
          pageSize: 'size',
        },
      },
    }"
  >
    <div class="play-shell">
      <ComponentMenu />

      <main class="play-main">
        <header class="play-header">
          <ProButton @click="handlePrimaryColor">#1677ff</ProButton>
          <ProButton @click="handleDefaultColor">#006be6</ProButton>
          <ProButton type="link" @click="handleDark">暗黑</ProButton>
        </header>

        <div class="play-content">
          <RouterView />
        </div>
      </main>
    </div>
  </ProConfigProvider>
</template>

<style scoped>
.play-shell {
  display: flex;
  min-height: 100vh;
}

.play-main {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}

.play-header {
  display: flex;
  gap: 8px;
  padding: 12px 24px;
  background: #fff;
  border-bottom: 1px solid #f0f0f0;
}

.play-content {
  flex: 1;
  min-width: 0;
  background: #fff;
}
</style>
```

- [ ] **Step 3: Add Vite alias**

Modify `play/vite.config.ts` alias block:

```ts
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      'pro-design-vue': fileURLToPath(
        new URL('../packages/pro-design-vue/index.ts', import.meta.url),
      ),
    },
  },
```

The resulting file must keep the existing plugins, server port, and less `modifyVars`.

- [ ] **Step 4: Delete unused old views**

Run:

```bash
rm "play/src/views/HomeView.vue" \
  "play/src/views/FormPlayground.vue" \
  "play/src/views/HomeView copy.vue" \
  "play/src/views/PerfOverlay.vue"
```

- [ ] **Step 5: Verify typecheck and unit tests**

Run:

```bash
pnpm typecheck && pnpm test:unit
```

Expected: PASS, with the new `exampleMeta` tests included.

- [ ] **Step 6: Commit**

```bash
git add play/src/router/index.ts play/src/App.vue play/vite.config.ts
git add -u play/src/views
git commit -m "feat(play): wire dynamic component routes"
```

---

### Task 4: Full verification

**Files:**
- No source changes expected.

- [ ] **Step 1: Run lint and unit tests**

```bash
pnpm lint && pnpm test:unit
```

Expected: PASS.

- [ ] **Step 2: Build play**

```bash
pnpm -C play build-only
```

Expected: PASS. Vite output must indicate example chunks are generated lazily.

- [ ] **Step 3: Build docs**

```bash
pnpm docs:build
```

Expected: PASS.

- [ ] **Step 4: Start play dev server**

```bash
pnpm dev
```

Expected: server starts on port 3000.

- [ ] **Step 5: Playwright smoke checks**

Open:

```text
http://127.0.0.1:3000/
```

Expected:

- URL redirects to the first generated component route.
- Left menu contains all component groups.
- `/components/table/search` renders the table search example.
- `/components/button/demo` renders the button demo example.
- `/components/form/basic` renders the form basic example.
- `/components/not-exist` shows the 404 state.
- Browser console has no component resolution errors.

- [ ] **Step 6: Final commit if verification required fixes**

If verification required source changes, commit them separately:

```bash
git add -A
git commit -m "fix(play): correct dynamic route verification issues"
```

If no changes were needed, do not create an empty commit.
