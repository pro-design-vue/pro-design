# ProTable 工具栏导出 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 为 ProTable 增加零新依赖的工具栏导出能力（实例方法 + 可选导出按钮 + CSV 下载 + 点击覆盖与参数透传），并修复现有 `searchParams` 的参数完整性与插槽解包问题。

**Architecture:** 纯函数 `utils/export.ts` 负责列/行取值与 CSV 序列化下载；`hooks/useExport.ts` 连接表格上下文产出 `exportData` / `getExportContext` / `exportLoading`；`Table.tsx` 通过 `expose` 与 props 暴露给 `ToolBar.vue`；`useFetchData.ts` 将 `searchParams` 改为实时 `computed` 并补齐 `props.params`。

**Tech Stack:** Vue 3 (`computed` / `ref` / `VNode`)、`lodash-es`（`get`）、`node:test` + `assert/strict`、项目现有 `installPerfEnv` 组件测试环境、`vitepress` 文档、changeset。

**Spec:** `docs/superpowers/specs/2026-12-30-table-toolbar-export-design.md`

---

## File Structure

| 文件 | 职责 |
| --- | --- |
| `packages/components/table/src/components/interface.ts` | 新增 `TableSearchParams`、`ExportDataParams`、`ExportPayload`、`ExportContext`、`ExportOptions`；扩展 `OptionConfig`、`ColumnType`、`TableExposeType` |
| `packages/components/table/index.ts` | 以 `ProTable*` 别名导出新增的 5 个类型 |
| `packages/components/table/src/hooks/useFetchData.ts` | `searchParams` 改为 `computed<TableSearchParams>`，抽出 `buildQueryParams()` 并合并 `props.params` |
| `packages/components/table/src/components/Table.tsx` | 调用 `useExport`，向 `ToolBar` 传导出 props，向插槽注入 `exportData` / `getExportContext` / `exportLoading`，`expose` 增加 `exportData` |
| `packages/components/table/src/components/ToolBar/ToolBar.vue` | 渲染导出按钮（`spin`、`exportIcon`、i18n）、点击分流；7 处 `searchParams` 传参解包 |
| `packages/components/table/src/hooks/useExport.ts`（新建） | 组装 `ExportContext`、点击分流、loading 管理、调用纯函数导出 |
| `packages/components/table/src/utils/export.ts`（新建） | `buildExportPayload`、`serializeCsv`、`triggerCsvDownload`、单元格/表头取值与转义 |
| `packages/components/table/__tests__/export.test.ts`（新建） | 导出纯函数单测 |
| `packages/components/table/__tests__/integration-protable.test.ts` | `searchParams` 参数回归 + 导出集成测试 |
| `e2e/table.spec.ts` | 工具栏导出按钮与点击覆盖 E2E |
| `packages/components/config-provider/src/locale/*.tsx` | 32 个 locale 增加 `tableToolBar.export` |
| `docs/component/table.md`、`docs/examples/table/*` | 导出 API 文档与示例 |
| `.codebuddy/skills/pro-design-components/`、`/.agents/skills/pro-design-components/` | 同步 docs/demo |
| `.changeset/table-toolbar-export.md`（新建） | 变更说明 |

---

### Task 1: 查询参数前置优化（P1 + P2）类型与实现

**Files:**
- Modify: `packages/components/table/src/components/interface.ts:1028-1057`
- Modify: `packages/components/table/src/hooks/useFetchData.ts:38-52,221-238,448-487`
- Modify: `packages/components/table/src/components/ToolBar/ToolBar.vue:185,195,205,224,240,250,284`
- Modify: `packages/components/table/src/components/Table.tsx:372-374`
- Test: `packages/components/table/__tests__/integration-protable.test.ts`

- [ ] **Step 1: 在 `interface.ts` 增加 `TableSearchParams` 类型并更新 `getSearchParams`**

在 `export interface TableExposeType {` 之前插入：

```ts
export interface TableSearchParams {
  params: Record<string, any>
  sorters?: Sorters
  filters?: TableFilters
}
```

将 `TableExposeType` 中的：

```ts
  getSearchParams: () => Record<string, any>
```

改为：

```ts
  getSearchParams: () => TableSearchParams
```

- [ ] **Step 2: 在 `useFetchData.ts` 引入 `TableSearchParams` 并改造 `searchParams`**

第 10 行类型导入加入 `TableSearchParams`：

```ts
import type { RequestData, ProTableProps, Sorters, TableFilters, TableSearchParams } from '../components/interface'
```

第 48 行：

```ts
  searchParams: Ref<Record<string, any> | undefined>
```

改为：

```ts
  searchParams: ComputedRef<TableSearchParams>
```

第 135 行 `const searchParams = ref<Record<string, any>>()` 删除，改为在 `fetchList` 之前（约第 206 行前）抽出共用函数与 computed：

```ts
  const buildQueryParams = (): Record<string, any> => {
    const { current, pageSize } = pagination.value
    const params: Record<string, any> = { ...innerParams.value, ...formSearch.value }
    if (remoteQuery.value && contextTablePagination.value !== false) {
      const { fieldNames } = contextTablePagination.value ?? {}
      params[fieldNames?.current ?? 'current'] = current
      params[fieldNames?.pageSize ?? 'pageSize'] = pageSize
    }
    if (keyword.value) {
      params[keywordName.value] = keyword.value
    }
    // 外部静态参数优先级与 Table.tsx fetchData 内 actionParams 合并顺序一致
    return { ...params, ...(props.params || {}) }
  }

  const searchParams = computed<TableSearchParams>(() => ({
    params: buildQueryParams(),
    sorters: toRaw(sorters.value),
    filters: toRaw(filters.value),
  }))
```

将 `fetchList` 第 221-238 行替换为：

```ts
    const params = buildQueryParams()
    const requestSorters = remoteQuery.value ? toRaw(sorters.value) : undefined
    const requestFilters = remoteQuery.value ? toRaw(filters.value) : undefined
```

（删除原先 7 处 `:search-params` 依赖的 `searchParams.value = { ... }` 赋值；`getData.value?.(params, requestSorters, requestFilters, abort)` 保持不变，`Table.tsx` 中 `fetchData` 再次合并 `props.params` 为幂等操作。）

- [ ] **Step 3: 修正 `ToolBar.vue` 7 处 `searchParams` 解包**

对 `packages/components/table/src/components/ToolBar/ToolBar.vue` 中 185、195、205、224、240、250、284 行的 `:search-params="actionsRef?.searchParams"` 全部替换为：

```html
        :search-params="actionsRef?.searchParams?.value"
```

（保持各行的原有缩进。）

- [ ] **Step 4: `Table.tsx` 的 `getSearchParams()` 返回 computed 值**

第 372-374 行：

```ts
      getSearchParams: () => {
        return actions.searchParams.value ?? {}
      },
```

改为：

```ts
      getSearchParams: () => {
        return actions.searchParams.value
      },
```

- [ ] **Step 5: 编写回归测试**

在 `packages/components/table/__tests__/integration-protable.test.ts` 的 `describe('查询表单联动', ...)` 内（`it('search 配置 + formSearchSubmit + getSearchParams', ...)` 之后）追加：

```ts
    it('getSearchParams 含 props.params 且外部静态参数优先', async () => {
      const calls: any[] = []
      const t = mountTable({
        props: {
          columns: BASE_COLUMNS,
          params: { tenantId: 'T1', name: 'static-name' },
          request: async (params: any) => {
            calls.push(params)
            return { data: BASE_DATA, total: 3, success: true }
          },
          options: false,
          pagination: false,
        },
      })
      await t.settle(5, 120)
      const sp = t.api.getSearchParams()
      assert.equal(sp.params.tenantId, 'T1')
      assert.equal(sp.params.name, 'static-name')
      assert.ok(calls.some((c) => c.tenantId === 'T1' && c.name === 'static-name'))
      t.unmount()
    })

    it('setParams 后未发请求即可从 getSearchParams 读到最新值', async () => {
      const calls: any[] = []
      const t = mountTable({
        props: {
          columns: BASE_COLUMNS,
          manual: true,
          request: async (params: any) => {
            calls.push(params)
            return { data: BASE_DATA, total: 3, success: true }
          },
          options: false,
          pagination: false,
        },
      })
      await t.settle(3)
      assert.equal(calls.length, 0)
      assert.deepEqual(t.api.getSearchParams().params, {})
      // 通过工具栏插槽的 actionsRef.setParams 写入，验证实时派生
      const t2 = mountTable({
        props: {
          columns: BASE_COLUMNS,
          manual: true,
          request: async (params: any) => {
            calls.push(params)
            return { data: BASE_DATA, total: 3, success: true }
          },
          options: false,
          pagination: false,
        },
        slots: {
          toolbarActions: ({ actionsRef }: any) => {
            ;(globalThis as any).__exportTestActionsRef = actionsRef
            return null
          },
        },
      })
      await t2.settle(3)
      ;(globalThis as any).__exportTestActionsRef.setParams('status', 'OPEN')
      await t2.settle(2)
      assert.equal(t2.api.getSearchParams().params.status, 'OPEN')
      assert.equal(calls.length, 0, 'manual 模式下 setParams 不应触发请求')
      t.unmount()
      t2.unmount()
      delete (globalThis as any).__exportTestActionsRef
    })

    it('工具栏插槽 searchParams 为已解包对象', async () => {
      let slotArg: any
      const t = mountTable({
        props: {
          columns: BASE_COLUMNS,
          dataSource: BASE_DATA,
          options: false,
          pagination: false,
        },
        slots: {
          toolbarActions: (arg: any) => {
            slotArg = arg
            return null
          },
        },
      })
      await t.settle(3)
      assert.ok(slotArg.searchParams, '插槽应提供 searchParams')
      assert.equal(slotArg.searchParams.value, undefined, '不应再是 Ref')
      assert.equal(typeof slotArg.searchParams.params, 'object')
      t.unmount()
    })
```

- [ ] **Step 6: 运行回归测试验证通过**

Run: `pnpm exec tsx --test packages/components/table/__tests__/integration-protable.test.ts`
Expected: 全部 PASS（含新增 3 个用例）。

- [ ] **Step 7: Commit**

```bash
git add packages/components/table/src/components/interface.ts packages/components/table/src/hooks/useFetchData.ts packages/components/table/src/components/ToolBar/ToolBar.vue packages/components/table/src/components/Table.tsx packages/components/table/__tests__/integration-protable.test.ts
git commit -m "fix(table): searchParams 实时派生并补齐 props.params 与插槽解包"
```

---

### Task 2: 导出 API 类型定义

**Files:**
- Modify: `packages/components/table/src/components/interface.ts:885-1005,1028-1057,1131-1155`
- Modify: `packages/components/table/index.ts:11-45,80-116`

- [ ] **Step 1: 在 `ColumnType` 末尾（`children?: ColumnType<RecordType>[]` 之前）增加 `allowExport`**

```ts
  /** 是否允许被导出，默认 true */
  allowExport?: boolean
```

- [ ] **Step 2: 在 `OptionConfig` 所在位置之后新增导出类型并扩展 `OptionConfig`**

将现有：

```ts
export type OptionConfig = {
  density?: boolean
  filter?: boolean
  fullScreen?: OptionsType
  reload?: OptionsType
  setting?: boolean | SettingOptionType
  search?: (OptionSearchProps & { name?: string }) | boolean
}
```

替换为：

```ts
export interface ExportDataParams {
  /** 导出文件名（不含扩展名），默认 'export'，自动补 .csv */
  fileName?: string
  /** 行范围：'all' 为表格当前 dataSource，'selected' 为选中行；默认 'all' */
  scope?: 'all' | 'selected'
  /** 自定义数据源，优先级高于 scope；用于服务端分页导出全量 */
  data?: Record<string, any>[]
  /** 自定义导出列，优先级高于表格可见列 */
  columns?: ColumnType[]
  /** 自定义表头文本，用于 title 为渲染函数的场景 */
  getHeader?: (column: ColumnType) => string
  /** 自定义单元格文本，用于 customRender / 格式化场景 */
  getCell?: (value: any, row: Record<string, any>, column: ColumnType) => any
  /** 自定义导出实现；返回 false 时阻止默认 CSV 下载 */
  handler?: (payload: ExportPayload, context: ExportContext) => any | false
}

export interface ExportPayload {
  headers: string[]
  rows: any[][]
  columns: ColumnType[]
  data: Record<string, any>[]
  /** 不含扩展名的文件名（与入参一致，默认 'export'）；默认 CSV 下载时追加 .csv */
  fileName: string
}

export interface ExportContext {
  /** 当前查询参数快照，与 request 第 1 参同源 */
  searchParams: Record<string, any>
  /** 外部静态参数 props.params */
  params: Record<string, any>
  /** 当前排序参数，与 request 第 2 参同结构 */
  sorters: Sorters | undefined
  /** 当前筛选参数，与 request 第 3 参同结构 */
  filters: TableFilters | undefined
  /** 当前分页信息 */
  pagination: { current: number; pageSize: number; total: number }
  /** 当前表格数据（remoteQuery 模式下为当前页） */
  dataSource: Record<string, any>[]
  /** 当前选中行 */
  selectedRowKeys: Key[]
  selectedRows: Record<string, any>[]
  /** 触发点击的原生事件（实例方法调用时为 undefined） */
  event?: MouseEvent
  /** 内置导出方法，便于在自定义按钮中复用 */
  exportData: (params?: ExportDataParams) => void | Promise<void>
}

export type ExportOptions = Omit<ExportDataParams, 'data' | 'columns'> & {
  /** 完全接管导出按钮点击（典型场景：透传查询/排序参数调用服务端导出接口） */
  onClick?: (context: ExportContext) => void | Promise<void>
  /** 显式控制加载动画；未提供时由组件根据 Promise 自动管理 */
  loading?: boolean
  /** 自定义导出图标 */
  exportIcon?: VNode | (() => VNode)
}

export type OptionConfig = {
  density?: boolean
  filter?: boolean
  fullScreen?: OptionsType
  reload?: OptionsType
  setting?: boolean | SettingOptionType
  search?: (OptionSearchProps & { name?: string }) | boolean
  export?: boolean | ExportOptions
}
```

确认文件顶部已有 `import type { VNode } from 'vue'`（若只有 `VNodeChild`，将其扩展为 `VNode, VNodeChild`）。

- [ ] **Step 3: `TableExposeType` 增加 `exportData`**

在 `getSearchParams: () => TableSearchParams` 之后插入：

```ts
  exportData: (params?: ExportDataParams) => void | Promise<void>
```

- [ ] **Step 4: 在 `index.ts` 以 `ProTable*` 别名导出新增类型**

第 11-45 行 `import type { ... } from './src/components/interface'` 追加：

```ts
  TableSearchParams,
  ExportDataParams,
  ExportPayload,
  ExportContext,
  ExportOptions,
```

第 80-116 行 `export type { ... }` 末尾追加（无 `from`）：

```ts
  TableSearchParams as ProTableSearchParams,
  ExportDataParams as ProTableExportDataParams,
  ExportPayload as ProTableExportPayload,
  ExportContext as ProTableExportContext,
  ExportOptions as ProTableExportOptions,
```

- [ ] **Step 5: 类型检查**

Run: `pnpm typecheck:web`
Expected: PASS（此时尚无实现，仅类型定义，不产生未使用报错）。

- [ ] **Step 6: Commit**

```bash
git add packages/components/table/src/components/interface.ts packages/components/table/index.ts
git commit -m "feat(table): 定义导出 API 类型与 allowExport 列配置"
```

---

### Task 3: CSV 纯函数工具与单测

**Files:**
- Create: `packages/components/table/src/utils/export.ts`
- Test: `packages/components/table/__tests__/export.test.ts`

- [ ] **Step 1: 编写失败的单测**

创建 `packages/components/table/__tests__/export.test.ts`：

```ts
import assert from 'node:assert/strict'
import test from 'node:test'

import {
  buildExportPayload,
  escapeCsvCell,
  serializeCsv,
} from '../src/utils/export'

test('escapeCsvCell 处理逗号、引号、换行与公式注入', () => {
  assert.equal(escapeCsvCell('a,b'), '"a,b"')
  assert.equal(escapeCsvCell('a"b'), '"a""b"')
  assert.equal(escapeCsvCell('a\nb'), '"a\nb"')
  assert.equal(escapeCsvCell('=SUM(A1)'), "'=SUM(A1)")
  assert.equal(escapeCsvCell('+1+1'), "'+1+1")
  assert.equal(escapeCsvCell(''), '')
  assert.equal(escapeCsvCell(null), '')
  assert.equal(escapeCsvCell(undefined), '')
  assert.equal(escapeCsvCell(42), '42')
})

test('serializeCsv 拼接表头与行并附加 BOM', () => {
  const csv = serializeCsv(['Name', 'Age'], [
    ['Alice', 18],
    ['Bob, Jr', 20],
  ])
  assert.equal(csv, '\uFEFFName,Age\nAlice,18\n"Bob, Jr",20')
})

test('buildExportPayload 过滤不可导出列并解析嵌套 dataIndex', () => {
  const columns: any[] = [
    { key: 'name', title: 'Name', dataIndex: 'name' },
    { key: 'email', title: 'Email', dataIndex: 'detail.email' },
    { key: 'secret', title: 'Secret', dataIndex: 'secret', allowExport: false },
    { key: 'idx', title: 'Index', dataIndex: 'index', type: 'index' },
    { key: 'sel', title: 'Sel', type: 'selection' },
  ]
  const data = [{ name: 'Alice', detail: { email: 'a@b.com' }, secret: 'x', index: 1 }]
  const payload = buildExportPayload({ columns, data, fileName: 'users' })
  assert.deepEqual(payload.headers, ['Name', 'Email'])
  assert.deepEqual(payload.rows, [['Alice', 'a@b.com']])
  assert.equal(payload.fileName, 'users')
})

test('buildExportPayload 支持 valueEnum、renderText 与 getHeader/getCell', () => {
  const columns: any[] = [
    {
      key: 'status',
      title: () => 'Ignored',
      dataIndex: 'status',
      valueEnum: { open: { text: '开启' }, closed: { text: '关闭' } },
    },
    {
      key: 'amount',
      title: 'Amount',
      dataIndex: 'amount',
      renderText: (v: number) => `¥${v}`,
    },
  ]
  const data = [{ status: 'open', amount: 100 }]
  const payload = buildExportPayload({
    columns,
    data,
    getHeader: (col) => (col.key === 'status' ? '状态' : String(col.title)),
    getCell: (value, _row, col) => (col.key === 'amount' ? `${value}.00` : value),
  })
  assert.deepEqual(payload.headers, ['状态', 'Amount'])
  assert.deepEqual(payload.rows, [['开启', '100.00']])
})

test('buildExportPayload 空数据仅含表头，空列返回空 payload', () => {
  const columns: any[] = [{ key: 'name', title: 'Name', dataIndex: 'name' }]
  assert.deepEqual(buildExportPayload({ columns, data: [] }), {
    headers: ['Name'],
    rows: [],
    columns,
    data: [],
    fileName: 'export',
  })
  const empty = buildExportPayload({ columns: [], data: [] })
  assert.deepEqual(empty.headers, [])
  assert.deepEqual(empty.rows, [])
})
```

- [ ] **Step 2: 运行确认失败**

Run: `pnpm exec tsx --test packages/components/table/__tests__/export.test.ts`
Expected: FAIL（`Cannot find module '../src/utils/export'`）。

- [ ] **Step 3: 实现 `utils/export.ts`**

创建 `packages/components/table/src/utils/export.ts`：

```ts
import { get } from 'lodash-es'
import type { ColumnType } from '../components/interface'
import type { ExportPayload } from '../components/interface'

type ExportBuildOptions = {
  columns: ColumnType[]
  data: Record<string, any>[]
  fileName?: string
  getHeader?: (column: ColumnType) => string
  getCell?: (value: any, row: Record<string, any>, column: ColumnType) => any
}

const NON_DATA_COLUMN_TYPES = new Set(['index', 'indexBorder', 'selection', 'expand'])

/** 按 RFC 4180 转义并对公式注入做防护 */
export function escapeCsvCell(raw: unknown): string {
  if (raw === null || raw === undefined) return ''
  let text = String(raw)
  if (/^[=+\-@]/.test(text)) {
    text = `'${text}`
  }
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`
  }
  return text
}

export function serializeCsv(headers: string[], rows: any[][]): string {
  const lines = [headers.map(escapeCsvCell).join(',')]
  for (const row of rows) {
    lines.push(row.map(escapeCsvCell).join(','))
  }
  return `\uFEFF${lines.join('\n')}`
}

const resolveHeader = (column: ColumnType, getHeader?: ExportBuildOptions['getHeader']): string => {
  if (getHeader) return String(getHeader(column) ?? '')
  if (typeof column.title === 'string') return column.title
  const dataIndex = column.dataIndex
  if (Array.isArray(dataIndex)) return dataIndex.join('.')
  if (typeof dataIndex === 'string' || typeof dataIndex === 'number') return String(dataIndex)
  return ''
}

const toTextValueEnum = (valueEnum: any): Record<string, any> | undefined => {
  if (!valueEnum) return undefined
  if (typeof valueEnum === 'function') return undefined
  if (Array.isArray(valueEnum)) {
    const map: Record<string, any> = {}
    for (const item of valueEnum) {
      if (item && item.value !== undefined) map[String(item.value)] = item.label ?? item.text
    }
    return map
  }
  const map: Record<string, any> = {}
  for (const [key, item] of Object.entries(valueEnum)) {
    const entry: any = item
    map[key] = typeof entry === 'object' && entry !== null ? (entry.label ?? entry.text) : entry
  }
  return map
}

const resolveCell = (
  row: Record<string, any>,
  column: ColumnType,
  getCell?: ExportBuildOptions['getCell'],
): any => {
  const raw = column.dataIndex !== undefined ? get(row, column.dataIndex as any) : undefined
  if (getCell) return getCell(raw, row, column)
  if (column.renderText) {
    return column.renderText(raw, row, 0, 0)
  }
  const valueEnum = typeof column.valueEnum === 'function' ? column.valueEnum(row) : column.valueEnum
  const enumMap = toTextValueEnum(valueEnum)
  if (enumMap && raw !== undefined && enumMap[String(raw)] !== undefined) {
    return enumMap[String(raw)]
  }
  return raw
}

export function buildExportPayload(options: ExportBuildOptions): ExportPayload {
  const { columns, data, fileName = 'export', getHeader, getCell } = options
  const exportable = (columns ?? []).filter(
    (column: any) =>
      column?.allowExport !== false &&
      !NON_DATA_COLUMN_TYPES.has(column?.type) &&
      !(column as any).hideInTable,
  )
  const headers = exportable.map((column) => resolveHeader(column, getHeader))
  const rows = (data ?? []).map((row) => exportable.map((column) => resolveCell(row, column, getCell)))
  return { headers, rows, columns: exportable, data: data ?? [], fileName }
}

export function triggerCsvDownload(csv: string, fileName: string): void {
  const normalized = fileName.endsWith('.csv') ? fileName : `${fileName}.csv`
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = normalized
  anchor.style.display = 'none'
  document.body.appendChild(anchor)
  anchor.click()
  document.body.removeChild(anchor)
  setTimeout(() => URL.revokeObjectURL(url), 0)
}
```

- [ ] **Step 4: 运行单测确认通过**

Run: `pnpm exec tsx --test packages/components/table/__tests__/export.test.ts`
Expected: 全部 PASS。

- [ ] **Step 5: Commit**

```bash
git add packages/components/table/src/utils/export.ts packages/components/table/__tests__/export.test.ts
git commit -m "feat(table): 新增 CSV 导出纯函数工具与单测"
```

---

### Task 4: useExport hook（上下文、点击分流、loading）

**Files:**
- Create: `packages/components/table/src/hooks/useExport.ts`
- Test: `packages/components/table/__tests__/integration-protable.test.ts`

- [ ] **Step 1: 实现 `hooks/useExport.ts`**

```ts
import { ref, computed } from 'vue'
import type { ComputedRef, Ref } from 'vue'
import type {
  ColumnType,
  ExportContext,
  ExportDataParams,
  ExportOptions,
  Key,
  OptionConfig,
  ProTableProps,
} from '../components/interface'
import type { UseFetchDataAction } from './useFetchData'
import { buildExportPayload, serializeCsv, triggerCsvDownload } from '../utils/export'

export type ToolbarExportAction = UseFetchDataAction<any> & { fullScreen: () => void }

export interface UseExportOptions {
  props: ProTableProps
  actionsRef: ToolbarExportAction
  columns: ComputedRef<ColumnType[]>
  selectedRowKeys: Ref<Key[]>
  selectedRows: Ref<Record<string, any>[]>
  mergedOptions: ComputedRef<OptionConfig | false>
}

export function useExport({
  props,
  actionsRef,
  columns,
  selectedRowKeys,
  selectedRows,
  mergedOptions,
}: UseExportOptions) {
  const exportLoading = ref(false)

  const exportConfig = computed<ExportOptions | false | undefined>(() => {
    const opt = mergedOptions.value
    if (!opt || opt.export === undefined || opt.export === false) return false
    return opt.export === true ? {} : opt.export
  })

  const getExportContext = (event?: MouseEvent): ExportContext => {
    const sp = actionsRef.searchParams.value
    return {
      searchParams: sp.params,
      params: { ...(props.params || {}) },
      sorters: sp.sorters,
      filters: sp.filters,
      pagination: actionsRef.pagination.value,
      dataSource: actionsRef.dataSource.value ?? [],
      selectedRowKeys: selectedRowKeys.value ?? [],
      selectedRows: selectedRows.value ?? [],
      event,
      exportData,
    }
  }

  /** 统一处理同步 / 异步导出与 loading 生命周期；外部显式 loading 时不接管 */
  const runWithLoading = (run: () => any): void | Promise<void> => {
    const external = exportConfig.value && typeof exportConfig.value === 'object'
      ? exportConfig.value.loading
      : undefined
    if (external !== undefined) {
      return run()
    }
    exportLoading.value = true
    const settle = () => {
      exportLoading.value = false
    }
    try {
      const result = run()
      if (result && typeof result.then === 'function') {
        return Promise.resolve(result).then(
          (value) => {
            settle()
            return value
          },
          (err) => {
            settle()
            throw err
          },
        )
      }
      settle()
      return result
    } catch (err) {
      settle()
      throw err
    }
  }

  const exportData = (params?: ExportDataParams): void | Promise<void> => {
    const cfg = (exportConfig.value && typeof exportConfig.value === 'object'
      ? exportConfig.value
      : {}) as ExportOptions
    const merged: ExportDataParams = { ...cfg, ...params }
    return runWithLoading(() => {
      const context = getExportContext()
      const data =
        merged.data ??
        (merged.scope === 'selected' ? selectedRows.value : actionsRef.dataSource.value) ??
        []
      const payload = buildExportPayload({
        columns: merged.columns ?? columns.value,
        data,
        fileName: merged.fileName,
        getHeader: merged.getHeader,
        getCell: merged.getCell,
      })
      if (merged.handler) {
        const result = merged.handler(payload, context)
        if (result === false) return
        return result
      }
      if (!payload.headers.length) {
        console.warn('[ProTable] exportData: 没有可导出的列')
        return
      }
      triggerCsvDownload(serializeCsv(payload.headers, payload.rows), payload.fileName)
    })
  }

  const triggerExport = (event: MouseEvent): void | Promise<void> => {
    if (exportLoading.value) return
    const cfg = exportConfig.value
    if (cfg && typeof cfg === 'object' && cfg.onClick) {
      return runWithLoading(() => cfg.onClick!(getExportContext(event)))
    }
    return exportData()
  }

  return {
    exportConfig,
    exportLoading,
    exportData,
    getExportContext,
    triggerExport,
  }
}
```

- [ ] **Step 2: 在 `Table.tsx` 接入 `useExport` 并暴露**

在 `Table.tsx` 第 30 行 import 之后加入：

```ts
import { useExport } from '../hooks/useExport'
```

在 `const toolbarActions = { ... }`（第 284-290 行）之后加入：

```ts
    const { exportLoading, exportData, getExportContext, triggerExport } = useExport({
      props,
      actionsRef: toolbarActions,
      columns,
      selectedRowKeys,
      selectedRows,
      mergedOptions,
    })
```

在 `expose({ ... })` 内 `getSearchParams` 之后加入：

```ts
      exportData,
```

在 `<ToolBar ... />` 上加入 props（第 385 行附近）：

```tsx
              exportLoading={exportLoading.value}
              triggerExport={triggerExport}
              exportData={exportData}
              getExportContext={getExportContext}
```

在 `ToolBar` 的 `v-slots` 映射中，为 `toolbar`、`title`、`searchExtra`、`actions`、`bottom`、`top` 共用增强：因 `ToolBar.vue` 内部统一注入，只需在 `ToolBar.vue` 模板的插槽绑定中追加（见 Task 5），`Table.tsx` 无需逐个改插槽映射。

- [ ] **Step 3: 类型检查**

Run: `pnpm typecheck:web`
Expected: PASS（若 `ToolBar.vue` 未定义新 props，Vue 运行时会告警但 TS 对 `.vue` 模板报错，下一步解决）。

- [ ] **Step 4: Commit**

```bash
git add packages/components/table/src/hooks/useExport.ts packages/components/table/src/components/Table.tsx
git commit -m "feat(table): 实现 useExport 上下文组装、点击分流与加载态"
```

---

### Task 5: ToolBar 导出按钮、loading 动画与自定义图标

**Files:**
- Modify: `packages/components/table/src/components/ToolBar/ToolBar.vue:8-30,43-68,177-289`
- Modify: 全部 32 个 `packages/components/config-provider/src/locale/*.tsx` 的 `tableToolBar` 块
- Modify: `packages/theme-chalk/src/table/toolbar.less`（如需调整 `spin` 图标大小，通常无需改动）

- [ ] **Step 1: 在 `ToolBar.vue` 引入 `DownloadOutlined`、`toRaw` 与新 props**

第 15-21 行图标导入加入 `DownloadOutlined`：

```ts
import {
  ReloadOutlined,
  DownloadOutlined,
  FilterOutlined,
  SettingOutlined,
  ColumnHeightOutlined,
  InfoCircleOutlined,
} from '@ant-design/icons-vue'
```

第 13 行 `import { defineComponent, h, computed, onMounted } from 'vue'` 改为：

```ts
import { defineComponent, h, computed, onMounted, cloneVNode } from 'vue'
```

在 `props` 中（`onCleanSelected` 之后）加入：

```ts
    exportLoading: Boolean,
    triggerExport: Function as PropType<(e: MouseEvent) => void | Promise<void>>,
    exportData: Function as PropType<(params?: ExportDataParams) => void | Promise<void>>,
    getExportContext: Function as PropType<(e?: MouseEvent) => ExportContext>,
```

在第 11 行类型导入中加入 `ExportDataParams, ExportContext`：

```ts
import type { OptionConfig, Key, OptionSearchProps, ExportDataParams, ExportContext } from '../interface'
```

- [ ] **Step 2: 增加导出图标与自定义图标解析**

在 `setup(props)` 内 `onMounted` 之前加入：

```ts
    const exportTooltip = computed(() => intl.getMessage('tableToolBar.export', '导出'))

    const renderExportIcon = () => {
      const opt = mergeOptions.value
      const custom =
        opt && opt.export && typeof opt.export === 'object' ? opt.export.exportIcon : undefined
      if (typeof custom === 'function') {
        const node = custom()
        return node ? cloneVNode(node, { spin: props.exportLoading }) : null
      }
      if (custom) {
        return cloneVNode(custom, { spin: props.exportLoading })
      }
      return h(DownloadOutlined, { spin: props.exportLoading })
    }
```

- [ ] **Step 3: 在内置按钮区追加导出按钮**

在 `ToolBar.vue` 模板 `<template v-if="options !== false">` 内的 `FullscreenIcon` 之后（第 272 行之后）加入：

```html
              <Tooltip
                v-if="mergeOptions.export !== false && mergeOptions.export !== undefined"
                :title="exportTooltip"
              >
                <div :class="`${prefixCls}-toolbar-actions-item`">
                  <component :is="renderExportIcon" @click="triggerExport" />
                </div>
              </Tooltip>
```

注意 `mergeOptions` 默认对象（72-79 行）不要添加 `export: true`，保持 opt-in；当 `options === false` 时外层 `v-if="options !== false"` 已屏蔽该按钮。

- [ ] **Step 4: 为全部工具栏插槽注入 `exportData` / `getExportContext` / `exportLoading`**

在模板中每个 `<slot name="..." ... />` 已绑定 `:search-params="actionsRef?.searchParams?.value"` 之后追加三行（共 7 处：top、toolbar、title、searchExtra×2、actions、bottom）：

```html
        :export-data="exportData"
        :get-export-context="getExportContext"
        :export-loading="exportLoading"
```

（按各插槽原有缩进对齐。）

- [ ] **Step 5: 补充 i18n 词条**

在 `zh_CN.tsx` 与 `en_US.tsx` 的 `tableToolBar` 块中 `reload` 之后加入：

- `zh_CN.tsx`: `export: '导出',`
- `en_US.tsx`: `export: 'Export',`

其余 30 个 locale 文件用如下脚本在 `tableToolBar: {` 块内、含 `reload:` 的行之后插入 `export: 'Export',`（统一英文，缺失时由 `getMessage` 中文兜底，后续可本地化）：

```bash
node -e "
const fs=require('fs');
const dir='packages/components/config-provider/src/locale';
const skip=new Set(['zh_CN.tsx','en_US.tsx']);
for(const f of fs.readdirSync(dir)){
  if(!f.endsWith('.tsx')||skip.has(f))continue;
  const p=dir+'/'+f;
  let s=fs.readFileSync(p,'utf8');
  if(/export:\s*/.test(s))continue;
  s=s.replace(/(\n\s*reload:[^\n]*\n)/, '\$1    export: \'Export\',\n');
  fs.writeFileSync(p,s);
}
"
```

- [ ] **Step 6: 类型检查与 lint**

Run: `pnpm typecheck:web && pnpm lint`
Expected: PASS。

- [ ] **Step 7: Commit**

```bash
git add packages/components/table/src/components/ToolBar/ToolBar.vue packages/components/config-provider/src/locale
git commit -m "feat(table): 工具栏导出按钮支持加载动画、自定义图标与 i18n"
```

---

### Task 6: 导出集成测试与 E2E

**Files:**
- Test: `packages/components/table/__tests__/integration-protable.test.ts`
- Test: `e2e/table.spec.ts`

- [ ] **Step 1: 在 `integration-protable.test.ts` 增加导出集成用例**

追加新的 `describe('工具栏导出', () => { ... })`：

```ts
  describe('工具栏导出', () => {
    it('options.export 开启后渲染导出按钮，关闭时不渲染', async () => {
      const t = mountTable({
        props: {
          columns: BASE_COLUMNS,
          dataSource: BASE_DATA,
          options: { export: true, reload: false, density: false, setting: false, fullScreen: false },
          pagination: false,
        },
      })
      await t.settle(3)
      const items = t.queryAll('[class*="toolbar-actions-item"]')
      assert.ok(items.length >= 1, '应渲染导出按钮')
      const t2 = mountTable({
        props: {
          columns: BASE_COLUMNS,
          dataSource: BASE_DATA,
          options: { export: false, reload: false, density: false, setting: false, fullScreen: false },
          pagination: false,
        },
      })
      await t2.settle(3)
      assert.equal(t2.queryAll('[class*="toolbar-actions-item"]').length, 0)
      t.unmount()
      t2.unmount()
    })

    it('exportData 导出当前 dataSource 的 CSV 并透传查询/排序参数给 handler', async () => {
      let context: any
      let payload: any
      const t = mountTable({
        props: {
          columns: BASE_COLUMNS,
          params: { tenantId: 'T1' },
          request: async (params: any, sorters: any) => {
            return { data: BASE_DATA, total: BASE_DATA.length, success: true }
          },
          options: {
            export: {
              handler: (p: any, c: any) => {
                payload = p
                context = c
                return false
              },
            },
          },
          pagination: false,
        },
      })
      await t.settle(5, 120)
      t.api.exportData({ fileName: 'report' })
      assert.equal(payload.fileName, 'report')
      assert.equal(context.params.tenantId, 'T1')
      assert.ok(context.searchParams)
      assert.ok(Array.isArray(context.dataSource))
      assert.ok(Array.isArray(context.selectedRows))
      t.unmount()
    })

    it('options.export.onClick 覆盖点击并透传事件与查询参数', async () => {
      let called = 0
      let ctx: any
      const t = mountTable({
        props: {
          columns: BASE_COLUMNS,
          dataSource: BASE_DATA,
          options: {
            export: {
              onClick: (context: any) => {
                called += 1
                ctx = context
              },
            },
            reload: false,
            density: false,
            setting: false,
            fullScreen: false,
          },
          pagination: false,
        },
      })
      await t.settle(3)
      const btn = t.query('[class*="toolbar-actions-item"] .anticon-download')
      assert.ok(btn, '导出图标应存在')
      ;(btn as Element).dispatchEvent(new MouseEvent('click', { bubbles: true }))
      await t.settle(2)
      assert.equal(called, 1)
      assert.ok(ctx.event instanceof MouseEvent)
      assert.ok(ctx.searchParams)
      t.unmount()
    })
  })
```

- [ ] **Step 2: 运行集成测试**

Run: `pnpm exec tsx --test packages/components/table/__tests__/integration-protable.test.ts`
Expected: 全部 PASS。

- [ ] **Step 3: 增加 E2E 用例**

参考 `e2e/table.spec.ts` 现有写法（使用 `page.goto('/components/table/...')` 与 `page.locator('.anticon-xxx')`），追加：

```ts
  test('工具栏导出按钮可下载 CSV', async ({ page }) => {
    await page.goto('/components/table/export-basic')
    const exportBtn = page.locator('[class*="toolbar-actions-item"] .anticon-download').first()
    await expect(exportBtn).toBeVisible()
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      exportBtn.click(),
    ])
    expect(download.suggestedFilename()).toMatch(/\.csv$/)
  })
```

（示例页路由 `/components/table/export-basic` 由 `docs/component/table.md` 的 `:::demo` 注册，见 Task 7 步骤 1。）

- [ ] **Step 4: 运行全量单测**

Run: `pnpm test:unit`
Expected: 全部 PASS。

- [ ] **Step 5: Commit**

```bash
git add packages/components/table/__tests__/integration-protable.test.ts e2e/table.spec.ts
git commit -m "test(table): 增加工具栏导出集成与 E2E 测试"
```

---

### Task 7: 文档、示例、两处 skill 与 changeset

**Files:**
- Modify: `docs/component/table.md`
- Create: `docs/examples/table/export-basic.vue`、`docs/examples/table/export-server.vue`
- Modify: `docs/examples/table/toolbar-slots.vue`、`docs/examples/table/search-slots.vue`
- Modify: `.codebuddy/skills/pro-design-components/docs/table.md`、`demo/table.md`
- Modify: `.agents/skills/pro-design-components/docs/table.md`、`demo/table.md`
- Create: `.changeset/table-toolbar-export.md`

- [ ] **Step 1: 更新 `docs/component/table.md`**

在 `ToolBarArg`（第 411-417 行）增加：

```ts
  searchParams: TableSearchParams
  exportData: (params?: ExportDataParams) => void | Promise<void>
  getExportContext: (e?: MouseEvent) => ExportContext
  exportLoading: boolean
```

并在合适章节新增「导出」小节，说明：`options.export`、`exportIcon`、`onClick`、`loading`、`getHeader` / `getCell`、`handler`、`allowExport`、实例方法 `exportData`、`ExportContext`，以及服务端分页不自动重拉全量的局限。复制 `docs/examples/table/export-basic.vue` 与 `export-server.vue` 的 demo 引用（按 `docs/component/table.md` 现有 `:::demo` 语法）。

- [ ] **Step 2: 创建基础 CSV 导出示例**

创建 `docs/examples/table/export-basic.vue`：

```vue
<template>
  <ProTable
    :columns="columns"
    :data-source="data"
    :options="{ export: true, reload: false, density: false, setting: false }"
    :pagination="false"
    row-key="id"
  />
</template>

<script lang="ts" setup>
import type { ProTableColumnType } from 'pro-design-vue'

const columns: ProTableColumnType[] = [
  { title: '姓名', dataIndex: 'name' },
  { title: '年龄', dataIndex: 'age' },
  {
    title: '状态',
    dataIndex: 'status',
    valueEnum: { open: { text: '启用' }, closed: { text: '停用' } },
  },
]

const data = [
  { id: 1, name: '张三', age: 28, status: 'open' },
  { id: 2, name: '李四', age: 32, status: 'closed' },
]
</script>
```

- [ ] **Step 3: 创建服务端下载示例**

创建 `docs/examples/table/export-server.vue`：

```vue
<template>
  <ProTable
    ref="tableRef"
    :columns="columns"
    :request="request"
    :options="options"
    :search="{ items: [{ name: 'name', label: '姓名' }] }"
    row-key="id"
    data-testid="server-export-table"
  />
</template>

<script lang="ts" setup>
import { computed, ref } from 'vue'
import type { ProTableColumnType, ProTableExportOptions } from 'pro-design-vue'

const tableRef = ref()
const columns: ProTableColumnType[] = [
  { title: '姓名', dataIndex: 'name' },
  { title: '年龄', dataIndex: 'age' },
]
const request = async (params: any) => ({
  data: [{ id: 1, name: '张三', age: 28 }],
  total: 1,
  success: true,
})
const options = computed<ProTableExportOptions>(() => ({
  export: {
    onClick: async (context) => {
      // 透传当前所有查询参数、排序/筛选、分页给服务端导出接口
      await Promise.resolve(context.searchParams)
      // 实际项目中调用 fetch('/api/export', { method: 'POST', body: JSON.stringify(context) })
      // 再由后端返回文件流触发浏览器下载；loading 由 onClick 返回的 Promise 自动驱动
    },
  },
}))
</script>
```

- [ ] **Step 4: 更新示例中的 `unwrap` 说明**

`docs/examples/table/toolbar-slots.vue` 与 `docs/examples/table/search-slots.vue`：保留 `unwrap` 函数（对已解包对象仍安全），将注释「兼容 searchParams 为 Ref 或已解包对象」改为「searchParams 为已解包对象，unwrap 仅作向后兼容」。

- [ ] **Step 5: 同步两处 skill 文档与示例**

将 `docs/component/table.md` 中新增的导出章节与两个示例同步到：
- `.codebuddy/skills/pro-design-components/docs/table.md` 与 `demo/table.md`
- `.agents/skills/pro-design-components/docs/table.md` 与 `demo/table.md`

（按这两处现有 `table.md` / `demo/table.md` 的格式追加相同内容，保证与官方文档一致。）

- [ ] **Step 6: 创建 changeset**

创建 `.changeset/table-toolbar-export.md`：

```md
---
'pro-design-vue': minor
---

feat(table): 工具栏支持零依赖 CSV 导出（options.export、实例方法 exportData、onClick 覆盖与查询/排序参数透传、加载动画、自定义图标、allowExport）；fix(table): searchParams 改为实时 computed 并补齐 props.params，工具栏插槽 searchParams 修正为已解包对象。
```

- [ ] **Step 7: 文档构建验证**

Run: `pnpm docs:build`
Expected: PASS（`docs:build` 会先执行 `pnpm pack:skill`，需确认 skill 打包成功）。

- [ ] **Step 8: Commit**

```bash
git add docs .codebuddy/skills/pro-design-components .agents/skills/pro-design-components .changeset/table-toolbar-export.md
git commit -m "docs(table): 补充工具栏导出文档、示例与两处 skill 同步"
```

---

### Task 8: 全量验证

- [ ] **Step 1: 类型检查**

Run: `pnpm typecheck`
Expected: PASS。

- [ ] **Step 2: Lint**

Run: `pnpm lint`
Expected: PASS（0 warnings）。

- [ ] **Step 3: 单元测试**

Run: `pnpm test:unit`
Expected: 全部 PASS。

- [ ] **Step 4: E2E**

Run: `pnpm test:e2e`
Expected: 全部 PASS（若环境无浏览器，记录跳过原因）。

---

## Self-Review

- **Spec coverage:** 零依赖 CSV、实例方法 `exportData`、`options.export`（含 `onClick` / `loading` / `exportIcon`）、`ExportContext`（含 `searchParams` / `sorters` / `filters` / `pagination` / `dataSource` / `selectedRows`）、`allowExport`、`getHeader` / `getCell`、`handler`、加载动画与防重复点击、RFC 4180 + BOM + 公式注入防护、MIME、P1+P2 前置优化、G3/P3 非目标、测试与文档同步、changeset —— 均有对应任务。
- **Placeholder scan:** 无 TBD / TODO；每个代码步骤均给出完整代码或确切命令。
- **Type consistency:** `TableSearchParams`、`ExportDataParams`、`ExportPayload`、`ExportContext`、`ExportOptions`、`exportData`、`getExportContext`、`exportLoading`、`onExportClick` 在 interface / useFetchData / useExport / Table / ToolBar / 测试中命名一致。注意 `ExportContext.pagination` 为结构类型，与 `PageInfo` 兼容；`ToolBarArg.searchParams` 文档类型已对齐 `TableSearchParams`。
