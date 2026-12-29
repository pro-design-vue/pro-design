# ProTable 树形表格内置异步加载 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 为 ProTable 树形表格新增内置异步加载能力（`loadData` / `onLoadError` / `rowIsLeaf`），展开未加载节点时自动请求、写入子节点并刷新，带 loading 态与失败重试。

**Architecture:** 独立 hook `useTreeLazyLoad` 集中管理 `loadingKeys`、判定、不可变写回与 emit 同步；纯判定与写回工具放 `utils/treeLazyLoad.ts` 便于单测；在 `useTableInteractions.onTriggerExpand` 挂钩触发，经 `TableContext` 把 loading 态传给 `BodyRow` / `ExpandIcon`。

**Tech Stack:** Vue 3.5 + TypeScript + `node:test` / `tsx` + `@ant-design/icons-vue` + Less。

**Spec:** `docs/superpowers/specs/2026-12-29-tree-lazy-load-design.md`

---

## File Structure

| 文件 | 职责 |
| --- | --- |
| `packages/components/table/src/utils/treeLazyLoad.ts` (新建) | 纯函数：`getRowLoadState` 三层判定、`writeChildrenByIndexs` 不可变写回 |
| `packages/components/table/src/hooks/core/useTreeLazyLoad.ts` (新建) | hook：管理 `loadingKeys`、`loadChildren`、调用 `loadData`、写回与 emit |
| `packages/components/table/src/components/interface.ts` (修改) | 新增 `loadData` / `onLoadError` / `rowIsLeaf` props 与 `RenderExpandIconProps.loading` |
| `packages/components/table/src/components/context/TableContext.ts` (修改) | Context 暴露 `loadingKeys` / `isLazyLoading` |
| `packages/components/table/src/hooks/core/useTableInteractions.ts` (修改) | `onTriggerExpand` 展开时调用 `loadChildren` |
| `packages/components/table/src/hooks/core/useProTableCore.ts` (修改) | `expandType` 判定、装配 hook、注入 Context |
| `packages/components/table/src/components/Body/BodyRow.vue` (修改) | `hasNestChildren` 三层判定、传 `loading` 给 `ExpandIcon` |
| `packages/components/table/src/components/ExpandIcon.vue` (修改) | `loading` prop、`LoadingOutlined`、抑制点击 |
| `packages/theme-chalk/src/table/table.less` (修改) | `-row-expand-icon-loading` 样式 |
| `packages/components/table/__tests__/tree-lazy-load.test.ts` (新建) | 纯函数单测 + 组件级集成测试 |
| `docs/component/table-expand.md` (修改) | 新增章节与 API/事件表 |
| `docs/examples/table/expand-tree-lazy.vue` (新建) | 官方示例 |
| `.codebuddy/skills/pro-design-components/docs/table-expand.md` (修改) | skill 文档同步 |
| `.codebuddy/skills/pro-design-components/demo/table.md` (修改) | skill 示例索引同步 |
| `.agents/skills/pro-design-components/docs/table-expand.md` (修改) | skill 文档同步 |
| `.agents/skills/pro-design-components/demo/table.md` (修改) | skill 示例索引同步 |

---

### Task 1: 纯判定与写回工具

**Files:**
- Create: `packages/components/table/src/utils/treeLazyLoad.ts`
- Test: `packages/components/table/__tests__/tree-lazy-load.test.ts`

- [ ] **Step 1: 写失败测试**

创建 `packages/components/table/__tests__/tree-lazy-load.test.ts`：

```ts
import assert from 'node:assert/strict'
import test from 'node:test'

import { getRowLoadState, writeChildrenByIndexs } from '../src/utils/treeLazyLoad'

test('getRowLoadState: 无 children 字段且配置 loadData 时为 loadable', () => {
  assert.equal(
    getRowLoadState({ id: 1 }, 'children', { loadData: async () => [] }),
    'loadable',
  )
})

test('getRowLoadState: 无 children 字段且未配置 loadData 时为 none', () => {
  assert.equal(getRowLoadState({ id: 1 }, 'children', {}), 'none')
})

test('getRowLoadState: children 为数组按长度区分 loaded / leaf', () => {
  const opts = { loadData: async () => [] }
  assert.equal(getRowLoadState({ id: 1, children: [{ id: 2 }] }, 'children', opts), 'loaded')
  assert.equal(getRowLoadState({ id: 1, children: [] }, 'children', opts), 'leaf')
})

test('getRowLoadState: isLeaf 字段或 rowIsLeaf 优先判定为 leaf', () => {
  const opts = { loadData: async () => [], rowIsLeaf: (r: any) => r.noChild === true }
  assert.equal(getRowLoadState({ id: 1, isLeaf: true }, 'children', opts), 'leaf')
  assert.equal(getRowLoadState({ id: 1, noChild: true }, 'children', opts), 'leaf')
  assert.equal(getRowLoadState({ id: 1, children: [{ id: 2 }], isLeaf: true }, 'children', opts), 'leaf')
})

test('getRowLoadState: 自定义 childrenColumnName 生效', () => {
  const opts = { loadData: async () => [] }
  assert.equal(getRowLoadState({ id: 1, subList: [{ id: 2 }] }, 'subList', opts), 'loaded')
  assert.equal(getRowLoadState({ id: 1 }, 'subList', opts), 'loadable')
})

test('writeChildrenByIndexs: 根级写回保持原数组不变', () => {
  const data = [{ id: 1 }, { id: 2 }]
  const next = writeChildrenByIndexs(data, [0], 'children', [{ id: 11 }])
  assert.deepEqual(next.map((r) => r.id), [1, 2])
  assert.deepEqual(next[0].children, [{ id: 11 }])
  assert.equal(data[0].children, undefined)
  assert.notEqual(next, data)
  assert.notEqual(next[0], data[0])
})

test('writeChildrenByIndexs: 嵌套路径写回只替换目标分支', () => {
  const data = [
    { id: 1, children: [{ id: 11, children: [{ id: 111 }] }, { id: 12 }] },
    { id: 2 },
  ]
  const next = writeChildrenByIndexs(data, [0, 1], 'children', [{ id: 121 }])
  assert.deepEqual(next[0].children[1].children, [{ id: 121 }])
  assert.deepEqual(next[0].children[0].children, [{ id: 111 }])
  assert.deepEqual(next[0].children[1].id, 12)
  assert.equal(data[0].children[1].children, undefined)
})
```

- [ ] **Step 2: 运行测试确认失败**

Run: `pnpm exec tsx --test packages/components/table/__tests__/tree-lazy-load.test.ts`
Expected: FAIL（模块不存在）

- [ ] **Step 3: 实现工具函数**

创建 `packages/components/table/src/utils/treeLazyLoad.ts`：

```ts
import type { DefaultRecordType } from '../components/interface'

export type RowLoadState = 'leaf' | 'loaded' | 'loadable' | 'none'

export interface RowLoadOptions {
  loadData?: (record: any) => Promise<any>
  rowIsLeaf?: (record: any) => boolean
}

export function getRowLoadState(
  record: any,
  childrenColumnName: string,
  options: RowLoadOptions = {},
): RowLoadState {
  if (!record || typeof record !== 'object') return 'none'
  if (options.rowIsLeaf?.(record) === true || record.isLeaf === true) return 'leaf'
  const children = record[childrenColumnName]
  if (Array.isArray(children)) {
    return children.length > 0 ? 'loaded' : 'leaf'
  }
  if (options.loadData && (children === undefined || children === null)) {
    return 'loadable'
  }
  return 'none'
}

export function writeChildrenByIndexs<T = DefaultRecordType>(
  data: T[],
  indexs: number[],
  childrenColumnName: string,
  children: T[],
): T[] {
  if (indexs.length === 0) return data
  const [index, ...rest] = indexs
  const next = data.slice()
  const target = next[index]
  if (rest.length === 0) {
    next[index] = { ...target, [childrenColumnName]: children }
    return next
  }
  const parentChildren = Array.isArray((target as any)?.[childrenColumnName])
    ? (target as any)[childrenColumnName]
    : []
  next[index] = {
    ...target,
    [childrenColumnName]: writeChildrenByIndexs(
      parentChildren,
      rest,
      childrenColumnName,
      children,
    ),
  }
  return next
}
```

- [ ] **Step 4: 运行测试确认通过**

Run: `pnpm exec tsx --test packages/components/table/__tests__/tree-lazy-load.test.ts`
Expected: PASS（7 个测试）

---

### Task 2: API 类型定义

**Files:**
- Modify: `packages/components/table/src/components/interface.ts`

- [ ] **Step 1: 扩展 `RenderExpandIconProps`**

在 `interface.ts` 第 172-178 行，`RenderExpandIconProps` 增加 `loading`：

```ts
export interface RenderExpandIconProps<RecordType> {
  prefixCls: string
  expanded: boolean
  record: RecordType
  expandable: boolean
  onExpand: TriggerEventHandler<RecordType>
  loading?: boolean
}
```

- [ ] **Step 2: 在 `baseTableProps` 新增三个属性**

在 `rowExpandable`（第 421-424 行）之后插入：

```ts
  loadData: {
    type: Function as PropType<(record: T) => Promise<T[]>>,
    default: undefined,
  },
  onLoadError: {
    type: Function as PropType<(error: Error, record: T) => void>,
    default: undefined,
  },
  rowIsLeaf: {
    type: Function as PropType<(record: T) => boolean>,
    default: undefined,
  },
```

- [ ] **Step 3: 类型检查**

Run: `pnpm run typecheck:web`
Expected: PASS（新增属性为可选，现有代码不受影响）

---

### Task 3: `useTreeLazyLoad` hook

**Files:**
- Create: `packages/components/table/src/hooks/core/useTreeLazyLoad.ts`
- Test: `packages/components/table/__tests__/tree-lazy-load.test.ts`

- [ ] **Step 1: 追加 hook 测试**

在 `tree-lazy-load.test.ts` 末尾追加：

```ts
test('loadChildren: 展开未加载节点触发 loadData、写回 rawData 并 emit', async () => {
  const { shallowRef, computed, nextTick } = await import('vue')
  const { useTreeLazyLoad } = await import('../src/hooks/core/useTreeLazyLoad')
  const rows = [{ id: 1, name: 'root' }]
  const rawData = shallowRef<any[]>(rows)
  const emitted: any[] = []
  const calls: any[] = []
  const hook = useTreeLazyLoad({
    props: {
      loadData: async (record: any) => {
        calls.push(record)
        return [{ id: 2, name: 'child' }]
      },
    },
    rawData,
    childrenColumnName: computed(() => 'children'),
    getIndexsByKey: (key: any) => (key === 1 ? [0] : undefined),
    emitDataSourceChange: (data: any[]) => emitted.push(data),
  } as any)

  await hook.loadChildren(rows[0], 1)
  await nextTick()

  assert.equal(calls.length, 1)
  assert.equal(rawData.value[0].children.length, 1)
  assert.equal(rawData.value[0].children[0].id, 2)
  assert.equal(emitted.length, 1)
  assert.equal(emitted[0], rawData.value)
  assert.equal(hook.loadingKeys.value.has(1), false)
})

test('loadChildren: 加载中重复调用不重复请求', async () => {
  const { shallowRef, computed } = await import('vue')
  const { useTreeLazyLoad } = await import('../src/hooks/core/useTreeLazyLoad')
  let resolveFn!: (v: any[]) => void
  let calls = 0
  const hook = useTreeLazyLoad({
    props: {
      loadData: () => {
        calls++
        return new Promise((resolve) => {
          resolveFn = resolve
        })
      },
    },
    rawData: shallowRef<any[]>([{ id: 1 }]),
    childrenColumnName: computed(() => 'children'),
    getIndexsByKey: () => [0],
    emitDataSourceChange: () => {},
  } as any)

  const p1 = hook.loadChildren({ id: 1 }, 1)
  assert.equal(hook.loadingKeys.value.has(1), true)
  await hook.loadChildren({ id: 1 }, 1)
  assert.equal(calls, 1)
  resolveFn([{ id: 2 }])
  await p1
})

test('loadChildren: 失败触发 onLoadError、不写 children 且可重试', async () => {
  const { shallowRef, computed } = await import('vue')
  const { useTreeLazyLoad } = await import('../src/hooks/core/useTreeLazyLoad')
  const errors: any[] = []
  let calls = 0
  const hook = useTreeLazyLoad({
    props: {
      loadData: async () => {
        calls++
        if (calls === 1) throw new Error('network')
        return [{ id: 2 }]
      },
      onLoadError: (err: Error, record: any) => errors.push([err.message, record.id]),
    },
    rawData: shallowRef<any[]>([{ id: 1 }]),
    childrenColumnName: computed(() => 'children'),
    getIndexsByKey: () => [0],
    emitDataSourceChange: () => {},
  } as any)

  await hook.loadChildren({ id: 1 }, 1)
  assert.equal(errors.length, 1)
  assert.deepEqual(errors[0], ['network', 1])
  assert.equal(hook.loadingKeys.value.has(1), false)

  await hook.loadChildren({ id: 1 }, 1)
  assert.equal(calls, 2)
})

test('loadChildren: 叶子行或加载期间路径消失均不写回', async () => {
  const { shallowRef, computed } = await import('vue')
  const { useTreeLazyLoad } = await import('../src/hooks/core/useTreeLazyLoad')
  let calls = 0
  const rawData = shallowRef<any[]>([{ id: 1 }])
  const hook = useTreeLazyLoad({
    props: { loadData: async () => { calls++; return [{ id: 2 }] } },
    rawData,
    childrenColumnName: computed(() => 'children'),
    getIndexsByKey: () => undefined,
    emitDataSourceChange: () => {},
  } as any)

  await hook.loadChildren({ id: 1, isLeaf: true }, 1)
  assert.equal(calls, 0)
  await hook.loadChildren({ id: 1 }, 1)
  assert.equal(calls, 1)
  assert.equal(rawData.value[0].children, undefined)
})
```

- [ ] **Step 2: 运行测试确认失败**

Run: `pnpm exec tsx --test packages/components/table/__tests__/tree-lazy-load.test.ts`
Expected: FAIL（hook 模块不存在）

- [ ] **Step 3: 实现 hook**

创建 `packages/components/table/src/hooks/core/useTreeLazyLoad.ts`：

```ts
import { shallowRef, onBeforeUnmount } from 'vue'
import type { ComputedRef, ShallowRef } from 'vue'
import type { DefaultRecordType, Key, ProTableProps } from '../components/interface'
import { getRowLoadState, writeChildrenByIndexs } from '../../utils/treeLazyLoad'

export interface UseTreeLazyLoadOptions {
  props: ProTableProps
  rawData: ShallowRef<DefaultRecordType[]>
  childrenColumnName: ComputedRef<string>
  getIndexsByKey: (key: Key) => number[] | undefined
  emitDataSourceChange: (data: DefaultRecordType[]) => void
}

export const useTreeLazyLoad = (options: UseTreeLazyLoadOptions) => {
  const { props, rawData, childrenColumnName, getIndexsByKey, emitDataSourceChange } = options
  const loadingKeys = shallowRef<Set<Key>>(new Set())
  let unmounted = false
  onBeforeUnmount(() => {
    unmounted = true
  })

  const isLazyLoading = (key: Key) => loadingKeys.value.has(key)

  const setLoading = (key: Key, loading: boolean) => {
    const next = new Set(loadingKeys.value)
    if (loading) next.add(key)
    else next.delete(key)
    loadingKeys.value = next
  }

  const loadChildren = async (record: DefaultRecordType, key: Key) => {
    if (!props.loadData || loadingKeys.value.has(key)) return
    if (getRowLoadState(record, childrenColumnName.value, props) !== 'loadable') return
    setLoading(key, true)
    try {
      const children = await props.loadData(record)
      if (unmounted) return
      const indexs = getIndexsByKey(key)
      if (!indexs || indexs.length === 0) return
      const nextData = writeChildrenByIndexs(
        rawData.value,
        indexs,
        childrenColumnName.value,
        Array.isArray(children) ? children : [],
      )
      rawData.value = nextData
      emitDataSourceChange(nextData)
    } catch (error) {
      if (!unmounted) props.onLoadError?.(error as Error, record)
    } finally {
      if (!unmounted) setLoading(key, false)
    }
  }

  return { loadingKeys, isLazyLoading, loadChildren }
}
```

- [ ] **Step 4: 运行测试确认通过**

Run: `pnpm exec tsx --test packages/components/table/__tests__/tree-lazy-load.test.ts`
Expected: PASS（11 个测试）

---

### Task 4: 触发点与 Context 装配

**Files:**
- Modify: `packages/components/table/src/components/context/TableContext.ts`
- Modify: `packages/components/table/src/hooks/core/useTableInteractions.ts`
- Modify: `packages/components/table/src/hooks/core/useProTableCore.ts`

- [ ] **Step 1: `TableContext.ts` 扩展接口**

在 `TableContextProps` 中 `expandType` 附近（第 84 行后）增加：

```ts
  loadingKeys: Ref<Set<Key>>
  isLazyLoading: (key: Key) => boolean
```

- [ ] **Step 2: `useTableInteractions.ts` 挂钩**

在 `UseTableInteractionsOptions` 增加：

```ts
  loadChildren: (record: any, key: any) => void
```

在解构处增加 `loadChildren`，并把 `onTriggerExpand` 改为（第 192-208 行）：

```ts
  const onTriggerExpand = (record: any, key: any) => {
    let keys: any[]
    const hasKey = expandedRowKeys.value.has(key)
    if (hasKey) {
      expandedRowKeys.value.delete(key)
      keys = [...expandedRowKeys.value]
    } else {
      keys = [...expandedRowKeys.value, key]
      loadChildren(record, key)
    }
    // 受控模式下不改写内部默认态，由父组件通过 expandedRowKeys 回写
    if (props.expandedRowKeys === undefined) {
      defaultExpandedRowKeys.value = keys
    }
    emit('update:expandedRowKeys', keys)
    emit('expand', !hasKey, record)
    emit('expandedRowsChange', keys)
  }
```

- [ ] **Step 3: `useProTableCore.ts` 装配 hook**

在顶部 import 区增加：

```ts
import { useTreeLazyLoad } from './useTreeLazyLoad'
```

在 `useKVMap` 之后（第 224 行之后）插入装配：

```ts
  const { loadingKeys, isLazyLoading, loadChildren } = useTreeLazyLoad({
    props,
    rawData,
    childrenColumnName,
    getIndexsByKey,
    emitDataSourceChange,
  })
```

把 `expandType`（第 296-302 行）改为：

```ts
  const expandType = eagerComputed(() =>
    props.loadData
      ? 'nest'
      : rawData.value.some((column) => column?.[childrenColumnName.value]?.length)
        ? 'nest'
        : expandedRowRender.value
          ? 'row'
          : null,
  )
```

在 `useTableInteractions({...})` 调用（第 687-698 行）中增加 `loadChildren`：

```ts
    defaultExpandedRowKeys,
    emitDataSourceChange,
    loadChildren,
  })
```

在 `tableContext` 对象中（第 700 行起）增加：

```ts
    loadingKeys,
    isLazyLoading,
```

- [ ] **Step 4: 验证**

Run: `pnpm run typecheck:web && pnpm exec tsx --test packages/components/table/__tests__/tree-lazy-load.test.ts`
Expected: PASS

---

### Task 5: 展开图标判定与 loading 样式

**Files:**
- Modify: `packages/components/table/src/components/Body/BodyRow.vue`
- Modify: `packages/components/table/src/components/ExpandIcon.vue`
- Modify: `packages/theme-chalk/src/table/table.less`

- [ ] **Step 1: `BodyRow.vue` 三层判定与 loading 透传**

在 `<script>` 顶部 import 区增加：

```ts
import { getRowLoadState } from '../../utils/treeLazyLoad'
```

把 `hasNestChildren`（第 253-259 行）改为：

```ts
    const rowLoadState = computed(() =>
      getRowLoadState(props.record, tableContext.childrenColumnName.value, tableContext.props),
    )
    const hasNestChildren = computed(
      () => rowLoadState.value === 'loaded' || rowLoadState.value === 'loadable',
    )
    const expandLoading = computed(() => tableContext.isLazyLoading(props.rowKey!))
```

在 `setup` 的 return 对象中（第 399 行 `hasNestChildren,` 附近）增加 `expandLoading,`。

在模板两处 `<ExpandIcon`（第 503 行、第 542 行）各增加 `:loading="expandLoading"`。

- [ ] **Step 2: `ExpandIcon.vue` loading 态**

在 `<script lang="ts">` 顶部增加：

```ts
import { LoadingOutlined } from '@ant-design/icons-vue'
```

props 增加 `loading: Boolean,`。

`className` 中增加 `[`${expandIconClass}-loading`]: !!loading,`。

`handleClick` 改为：

```ts
      handleClick: () => {
        if (props.disabled || props.loading) {
          return
        }
        emit('expand', props.record)
      },
```

`<template>` 的 `<button>` 内增加 LoadingOutlined：

```vue
  <button
    v-else
    type="button"
    :class="className"
    :aria-label="label"
    @click.stop="handleClick"
  >
    <LoadingOutlined v-if="loading" />
  </button>
```

- [ ] **Step 3: `table.less` 补充 loading 样式**

在 `&-row-expand-icon` 块内（`&-arrow` 之前）增加：

```less
    &-loading {
      background: transparent;
      border-color: transparent;
      align-items: center;
      justify-content: center;
      color: hsl(var(--pro-primary));
      cursor: default;

      &::before,
      &::after {
        display: none;
      }
    }
```

- [ ] **Step 4: 验证**

Run: `pnpm run typecheck:web && pnpm run lint`
Expected: PASS

---

### Task 6: 组件级集成测试

**Files:**
- Test: `packages/components/table/__tests__/tree-lazy-load.test.ts`

- [ ] **Step 1: 追加组件级集成测试**

在 `tree-lazy-load.test.ts` 顶部增加集成测试引导（`node:test` 的 `describe` / `it` 与现有 `test` 混用）：

```ts
import { before, describe, it } from 'node:test'
import { installPerfEnv, flushFrames } from './perf/perf-env'

installPerfEnv()

let vue: any
let ProTable: any

function mountTable(options: { props: Record<string, any> }) {
  const { createApp, nextTick, h, defineComponent, ref } = vue
  const root = document.createElement('div')
  document.body.appendChild(root)
  const props = ref({ ...options.props })
  const Wrapper = defineComponent({
    setup() {
      return () => h(ProTable, { ...props.value })
    },
  })
  const app = createApp(Wrapper)
  app.config.warnHandler = () => {}
  app.mount(root)
  return {
    root,
    props,
    async settle(times = 5) {
      for (let i = 0; i < times; i++) {
        await nextTick()
        flushFrames(2)
      }
      await nextTick()
    },
    queryAll(selector: string) {
      return Array.from(root.querySelectorAll(selector))
    },
    unmount() {
      app.unmount()
      root.remove()
    },
  }
}
```

追加 `describe` 块：

```ts
describe('ProTable 树形异步加载（组件级）', () => {
  before(async () => {
    vue = await import('vue')
    ProTable = (await import('../index')).default
  })

  it('初始无 children 也能进入树形模式并展开加载子节点', async () => {
    const calls: any[] = []
    const table = mountTable({
      props: {
        columns: [{ title: '名称', dataIndex: 'name' }],
        dataSource: [{ id: 1, name: '根节点' }],
        rowKey: 'id',
        pagination: false,
        search: false,
        toolBar: false,
        loadData: async (record: any) => {
          calls.push(record.id)
          return [{ id: 2, name: '子节点' }]
        },
      },
    })
    await table.settle()

    const icons = table.queryAll('.pro-table-row-expand-icon')
    assert.equal(icons.length >= 1, true)
    ;(icons[0] as HTMLElement).dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await table.settle(8)
    await new Promise((r) => setTimeout(r, 30))
    await table.settle()

    assert.deepEqual(calls, [1])
    assert.equal(table.root.textContent?.includes('子节点'), true)
    table.unmount()
  })

  it('isLeaf 为 true 的行不显示可展开图标', async () => {
    let calls = 0
    const table = mountTable({
      props: {
        columns: [{ title: '名称', dataIndex: 'name' }],
        dataSource: [
          { id: 1, name: '可加载' },
          { id: 2, name: '叶子', isLeaf: true },
        ],
        rowKey: 'id',
        pagination: false,
        search: false,
        toolBar: false,
        loadData: async () => {
          calls++
          return []
        },
      },
    })
    await table.settle()
    const expandable = table.queryAll('.pro-table-row-expand-icon-collapsed')
    assert.equal(expandable.length, 1)
    assert.equal(calls, 0)
    table.unmount()
  })

  it('加载失败触发 onLoadError 且可再次点击重试', async () => {
    const errors: string[] = []
    let calls = 0
    const table = mountTable({
      props: {
        columns: [{ title: '名称', dataIndex: 'name' }],
        dataSource: [{ id: 1, name: '根节点' }],
        rowKey: 'id',
        pagination: false,
        search: false,
        toolBar: false,
        loadData: async () => {
          calls++
          if (calls === 1) throw new Error('fail')
          return [{ id: 2, name: '重试成功' }]
        },
        onLoadError: (err: Error) => errors.push(err.message),
      },
    })
    await table.settle()
    const icon = table.queryAll('.pro-table-row-expand-icon')[0] as HTMLElement
    icon.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await table.settle(8)
    await new Promise((r) => setTimeout(r, 30))
    assert.deepEqual(errors, ['fail'])
    assert.equal(table.root.textContent?.includes('重试成功'), false)

    icon.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await table.settle(8)
    await new Promise((r) => setTimeout(r, 30))
    await table.settle()
    assert.equal(calls, 2)
    assert.equal(table.root.textContent?.includes('重试成功'), true)
    table.unmount()
  })
})
```

- [ ] **Step 2: 运行测试**

Run: `pnpm exec tsx --test packages/components/table/__tests__/tree-lazy-load.test.ts`
Expected: PASS（14 个测试）

- [ ] **Step 3: 运行全量单测与类型检查**

Run: `pnpm run test:unit && pnpm run typecheck:web`
Expected: PASS

---

### Task 7: 官方文档与示例

**Files:**
- Modify: `docs/component/table-expand.md`
- Create: `docs/examples/table/expand-tree-lazy.vue`

- [ ] **Step 1: 新增官方示例**

创建 `docs/examples/table/expand-tree-lazy.vue`：

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { ProTable, type ProTableColumnType } from 'pro-design-vue'

const columns: ProTableColumnType[] = [
  { title: '名称', dataIndex: 'name', width: 200 },
  { title: '类型', dataIndex: 'type' },
]

const dataSource = ref([
  { id: '1', name: '根节点 A', type: '目录' },
  { id: '2', name: '根节点 B', type: '目录' },
  { id: '3', name: '叶子节点 C', type: '文件', isLeaf: true },
])

const childrenMap: Record<string, any[]> = {
  '1': [
    { id: '1-1', name: 'A-1', type: '文件', isLeaf: true },
    { id: '1-2', name: 'A-2', type: '目录' },
  ],
  '1-2': [{ id: '1-2-1', name: 'A-2-1', type: '文件', isLeaf: true }],
  '2': [{ id: '2-1', name: 'B-1', type: '文件', isLeaf: true }],
}

const loadData = async (record: any): Promise<any[]> => {
  await new Promise((resolve) => setTimeout(resolve, 400))
  return childrenMap[record.id] ?? []
}
</script>

<template>
  <ProTable
    :columns
    v-model:data-source="dataSource"
    :load-data="loadData"
    :pagination="false"
    :search="false"
    :tool-bar="false"
    row-key="id"
  />
</template>
```

- [ ] **Step 2: 更新 `docs/component/table-expand.md`**

在「树形展开配置」章节之后插入新章节：

```md
## 异步加载子节点

当子节点需要按需从服务端获取时，使用 `load-data` 传入 `(record) => Promise<RecordType[]>`，返回子节点数组即可；组件会自动把结果挂到 `children-column-name` 指定的字段并刷新，无需手动修改 `dataSource`。

判定规则（按优先级）：

1. 行上 `is-leaf: true`，或 `row-is-leaf(record)` 返回 `true` → 视为叶子，不显示展开图标、不触发 `load-data`；
2. `children-column-name` 字段为数组 → 已加载（空数组 `[]` 视为叶子）；
3. 字段为 `undefined` / `null` 且配置了 `load-data` → 可懒加载，展开时触发 `load-data`。

加载期间展开图标显示 loading 态并禁止重复请求；失败时保持未加载态可再次点击重试，并触发 `on-load-error`。`load-data` 返回 `[]` 后该行变为叶子。

:::::demo

table/expand-tree-lazy

:::::

> `load-data` 与 `request` 正交：使用 `request` 时若不配合 `v-model:data-source`，下次 `reload` 会用服务端数据覆盖 `rawData`，懒加载出的子树随之重置。懒加载仅由展开交互（点击展开图标、`expand-row-by-click`、自定义 `expand-icon` 内调用 `onExpand`）触发；直接通过受控 `expanded-row-keys` 赋值展开未加载节点不会自动触发 `load-data`。
```

在「表格属性」表末尾追加三行：

```md
| load-data | 展开未加载节点时异步获取子节点，返回子节点数组 | `(record: RecordType) => Promise<RecordType[]>` | - |
| on-load-error | 子节点加载失败回调 | `(error: Error, record: RecordType) => void` | - |
| row-is-leaf | 显式标记叶子行，优先级高于字段判定 | `(record: RecordType) => boolean` | - |
```

失败回调通过属性 `on-load-error` 提供，不新增独立事件，避免与属性语义重复。

- [ ] **Step 3: 验证文档构建**

Run: `pnpm run docs:build`
Expected: PASS

---

### Task 8: 同步两处 skill 文档与示例

**Files:**
- Modify: `.codebuddy/skills/pro-design-components/docs/table-expand.md`
- Modify: `.codebuddy/skills/pro-design-components/demo/table.md`
- Modify: `.agents/skills/pro-design-components/docs/table-expand.md`
- Modify: `.agents/skills/pro-design-components/demo/table.md`

- [ ] **Step 1: 同步两处 `docs/table-expand.md`**

在两份 `docs/table-expand.md` 的「树形展开配置」章节后插入：

```md
## 异步加载子节点

使用 `load-data` 按需加载子节点：`(record) => Promise<RecordType[]>`，返回子节点数组，组件自动挂到 `children-column-name` 字段并刷新。判定优先级：`is-leaf: true` 或 `row-is-leaf(record)` → 叶子；字段为数组 → 已加载（`[]` 为叶子）；字段为 `undefined` / `null` 且配置 `load-data` → 可懒加载。加载中展开图标为 loading 态且防重复，失败触发 `on-load-error` 并可重试。见 `docs/examples/table/expand-tree-lazy.vue`。
```

在两份文件的「表格属性」表末尾追加：

```md
| load-data | 展开未加载节点时异步获取子节点 | `(record) => Promise<RecordType[]>` | - |
| on-load-error | 子节点加载失败回调 | `(error: Error, record) => void` | - |
| row-is-leaf | 显式标记叶子行 | `(record) => boolean` | - |
```

- [ ] **Step 2: 同步两处 `demo/table.md`**

在两份 `demo/table.md` 中「完整配置示例见 `docs/examples/table/expand-tree-config.vue` ...」那一行之后追加：

```md
异步加载子节点示例见 `docs/examples/table/expand-tree-lazy.vue`（`load-data`、`is-leaf`、`on-load-error`）。
```

- [ ] **Step 3: 最终验证**

Run: `pnpm run test:unit && pnpm run typecheck:web && pnpm run lint`
Expected: PASS
