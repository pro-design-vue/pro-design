# Filter Output Field Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 让列级 `filter.field` 把过滤值以自定义字段名输出到全部对外过滤状态：单值输出单个别名，区间用 `'start|end'` 拆成两个字段。

**Architecture:** 唯一汇聚点 `useFilter.ts` 的 `generateFilterInfo` 负责生成对外 `TableFilters`。在该函数注入别名字段即可覆盖 `v-model:filters` / `onFiltersChange` / `onChange` / `request` 全部出口，无需改动内部 `filterStates` / 本地过滤 / 受控回写。`FilterConfig` 新增可选 `field?: string`。

**Tech Stack:** Vue 3、TypeScript、Node 内置 `node:test`（经 tsx 运行）、pnpm。

---

### Task 1: FilterConfig 新增 field 字段类型

**Files:**
- Modify: `packages/components/table/src/components/interface.ts:785-799`（`FilterConfig`）

- [ ] **Step 1: 添加 field?: string 及注释**

在 `FilterConfig` 的 `onFilter` 之后追加：

```ts
  /** 自定义对外输出字段名：单值为单个字段名；区间用 'start|end' 形式拆成两个字段 */
  field?: string
```

最终 `FilterConfig` 为：

```ts
export interface FilterConfig<RecordType = DefaultRecordType> {
  /** 过滤控件类型，默认从 valueType 推导，推导不出默认 text */
  fieldType?: FilterFieldType
  /** 透传给过滤控件的 props */
  fieldProps?: Record<string, any>
  /** 值枚举，用于 select / radioGroup / checkboxGroup / treeSelect / cascader */
  valueEnum?:
    | ((row: RecordType) => Record<string, ValueEnumType>)
    | Record<string, ValueEnumType>
    | ValueEnumType[]
  /** 默认值 */
  defaultValue?: any
  /** 自定义前端过滤函数 */
  onFilter?: FilterFn<RecordType>
  /** 自定义对外输出字段名：单值为单个字段名；区间用 'start|end' 形式拆成两个字段 */
  field?: string
}
```

- [ ] **Step 2: 类型检查**

Run: `cd /Users/shen/Desktop/pro-design/pro-design-vue && npx vue-tsc -p tsconfig.web.json --noEmit`
Expected: 退出码 0，无错误。

- [ ] **Step 3: Commit**

```bash
cd /Users/shen/Desktop/pro-design/pro-design-vue
git add packages/components/table/src/components/interface.ts
git commit -m "feat(components): add filter.field to FilterConfig type"
```

---

### Task 2: generateFilterInfo 注入别名字段（含单测）

**Files:**
- Modify: `packages/components/table/src/hooks/useFilter.ts:83-112`
- Test: `packages/components/table/__tests__/filter-field.test.ts`（新建）

- [ ] **Step 1: 编写失败测试**

新建 `packages/components/table/__tests__/filter-field.test.ts`，包含下列全部测试（先写测试，此刻实现未完成，应失败）：

```ts
import assert from 'node:assert/strict'
import test from 'node:test'

import dayjs from 'dayjs'
import { computed, reactive, shallowRef, nextTick } from 'vue'
import type { DefaultRecordType, FinallyColumnType } from '../src/components/interface'
import useFilter, { generateFilterInfo } from '../src/hooks/useFilter'

const column = (def: Record<string, any>) => def as FinallyColumnType

// 单值别名：text
test('单值 filter.field 输出别名字段，原 key 保留', () => {
  const col = column({
    columnKey: 'name',
    dataIndex: 'name',
    filter: { fieldType: 'text', field: 'userName' },
  })
  const result = generateFilterInfo([{ key: 'name', filteredKeys: 'Alice', column: col }])
  assert.deepEqual(result, { name: 'Alice', userName: 'Alice' })
})

// 单值别名：清除时 null
test('单值 filter.field 在清除时输出 null 别名', () => {
  const col = column({
    columnKey: 'name',
    filter: { fieldType: 'text', field: 'userName' },
  })
  const result = generateFilterInfo([{ key: 'name', filteredKeys: null, column: col }])
  assert.deepEqual(result, { name: null, userName: null })
})

// 区间拆分：digitRange
test('区间 filter.field 用 | 拆成 start/end 两个字段', () => {
  const col = column({
    columnKey: 'score',
    filter: { fieldType: 'digitRange', field: 'minScore|maxScore' },
  })
  const result = generateFilterInfo([{ key: 'score', filteredKeys: [60, 90], column: col }])
  assert.deepEqual(result, { score: [60, 90], minScore: 60, maxScore: 90 })
})

// 区间拆分：dateRange（已格式化值不二次格式化）
test('区间别名复用已格式化的日期字符串', () => {
  const col = column({
    columnKey: 'createdAt',
    filter: { fieldType: 'dateRange', field: 'startTime|endTime' },
  })
  const states = [
    {
      key: 'createdAt',
      filteredKeys: [dayjs('2024-01-01'), dayjs('2024-01-31')],
      column: col,
    },
  ]
  const result = generateFilterInfo(states as any, 'string')
  assert.deepEqual(result, {
    createdAt: ['2024-01-01', '2024-01-31'],
    startTime: '2024-01-01',
    endTime: '2024-01-31',
  })
})

// dateFormatter=number 时别名为时间戳
test('区间别名与 dateFormatter=number 组合输出时间戳', () => {
  const col = column({
    columnKey: 'createdAt',
    filter: { fieldType: 'dateRange', field: 'startTime|endTime' },
  })
  const start = dayjs('2024-01-01')
  const end = dayjs('2024-01-31')
  const result = generateFilterInfo(
    [{ key: 'createdAt', filteredKeys: [start, end], column: col }] as any,
    'number',
  )
  assert.deepEqual(result, {
    createdAt: [start.valueOf(), end.valueOf()],
    startTime: start.valueOf(),
    endTime: end.valueOf(),
  })
})

// 含 | 但非数组：跳过别名
test('field 含 | 但过滤值非二元数组时不产出别名', () => {
  const col = column({
    columnKey: 'name',
    filter: { fieldType: 'text', field: 'a|b' },
  })
  const result = generateFilterInfo([{ key: 'name', filteredKeys: 'Alice', column: col }])
  assert.deepEqual(result, { name: 'Alice' })
})

// 含 | 且数组长度 > 2：只取前两项
test('field 含 | 且数组超过两项时只取前两项', () => {
  const col = column({
    columnKey: 'score',
    filter: { fieldType: 'digitRange', field: 'min|max' },
  })
  const result = generateFilterInfo([{ key: 'score', filteredKeys: [1, 2, 3], column: col }])
  assert.deepEqual(result, { score: [1, 2, 3], min: 1, max: 2 })
})

// 多个 | ：按第一个拆分
test('field 含多个 | 时按第一个拆分，第二段保留剩余内容', () => {
  const col = column({
    columnKey: 'score',
    filter: { fieldType: 'digitRange', field: 'a|b|c' },
  })
  const result = generateFilterInfo([{ key: 'score', filteredKeys: [1, 2], column: col }])
  assert.deepEqual(result, { score: [1, 2], a: 1, 'b|c': 2 })
})

// 冲突：先写入者为准
test('别名与已有列 key 冲突时不覆盖', () => {
  const colA = column({
    columnKey: 'name',
    filter: { fieldType: 'text', field: 'shared' },
  })
  const colB = column({
    columnKey: 'shared',
    filter: { fieldType: 'text', field: 'other' },
  })
  const result = generateFilterInfo([
    { key: 'shared', filteredKeys: 'B', column: colB },
    { key: 'name', filteredKeys: 'A', column: colA },
  ])
  assert.equal(result.shared, 'B', '已存在的 shared 不被 name 列的别名覆盖')
  assert.equal(result.other, 'B')
  assert.equal(result.name, 'A')
})

// 多选数组整体别名
test('不含 | 的 field 以数组整体作为别名值', () => {
  const col = column({
    columnKey: 'status',
    filter: { fieldType: 'select', field: 'statuses' },
  })
  const result = generateFilterInfo([
    { key: 'status', filteredKeys: ['ON', 'OFF'], column: col },
  ])
  assert.deepEqual(result, { status: ['ON', 'OFF'], statuses: ['ON', 'OFF'] })
})

// 旧版 filters 列表列
test('旧版 filters 列配置 field 时以 key 数组作为别名', () => {
  const col = column({
    columnKey: 'status',
    filters: [
      { text: 'ON', value: 'ON' },
      { text: 'OFF', value: 'OFF' },
    ],
    filter: { field: 'statusKeys' },
  })
  const result = generateFilterInfo([
    { key: 'status', filteredKeys: ['ON'], column: col },
  ])
  assert.deepEqual(result.status, ['ON'])
  assert.deepEqual(result.statusKeys, ['ON'])
})

// 经 useFilter 的对外出口（filters computed / onFiltersChange）
test('useFilter 的 filters 与 onFiltersChange 均含别名', async () => {
  const cols = shallowRef<FinallyColumnType[]>([
    column({ columnKey: 'createdAt', filter: { fieldType: 'dateRange', field: 'startTime|endTime' } }),
  ])
  const data = computed<DefaultRecordType[]>(() => [
    { key: 1, createdAt: dayjs('2024-01-01') },
    { key: 2, createdAt: dayjs('2024-02-01') },
  ])
  const emissions: any[] = []
  const { filters, changeFilter } = useFilter({} as any, data, cols, (f) => emissions.push(f))
  await nextTick()
  changeFilter({
    column: cols.value[0]!,
    key: 'createdAt',
    filteredKeys: [dayjs('2024-01-15'), dayjs('2024-01-31')],
  })
  await nextTick()
  for (const out of [filters.value, emissions[emissions.length - 1]]) {
    assert.deepEqual(out.createdAt, ['2024-01-15', '2024-01-31'])
    assert.equal(out.startTime, '2024-01-15')
    assert.equal(out.endTime, '2024-01-31')
  }
})

// 受控 filters 出口
test('受控 filters 中别名同样生效', async () => {
  const cols = shallowRef<FinallyColumnType[]>([
    column({ columnKey: 'name', filter: { fieldType: 'text', field: 'userName' } }),
  ])
  const data = computed<DefaultRecordType[]>(() => [{ key: 1, name: 'Alice' }])
  const props = reactive<any>({ filters: { name: 'Alice' } })
  const { filters } = useFilter(props, data, cols, () => {})
  await nextTick()
  assert.equal(filters.value.userName, 'Alice')
})
```

- [ ] **Step 2: 运行测试确认失败**

Run: `cd /Users/shen/Desktop/pro-design/pro-design-vue && npx tsx --test packages/components/table/__tests__/filter-field.test.ts`
Expected: 全部因缺少别名而失败（如 `result` 不含 `userName` / `startTime`）。

- [ ] **Step 3: 实现 generateFilterInfo 别名注入**

在 `packages/components/table/src/hooks/useFilter.ts` 的 `generateFilterInfo` 中，把主值写入后追加别名逻辑。完整替换 `filterStates.forEach` 回调体（第 89-108 行）为：

```ts
  filterStates.forEach(({ key, filteredKeys, column }) => {
    const hasFilterDropdown =
      column.filterDropdown || column?.slots?.filterDropdown || column.customFilterDropdown
    const { filters } = column
    let outputValue: ColumnFilterValue = null
    if (column.filter || hasFilterDropdown) {
      // `0` / `false` 也是合法的过滤值，不能用 `||` 判断
      const value = isEmptyFilterValue(filteredKeys) ? null : (filteredKeys ?? null)
      // 日期类过滤值对外统一转字符串/数字；内部过滤仍使用原始 dayjs 值
      const effectiveFormatter =
        (column as { dateFormatter?: ProTableDateFormatter }).dateFormatter ?? dateFormatter
      outputValue =
        value !== null && DATE_FILTER_FIELD_TYPES.includes(resolveFilterFieldType(column))
          ? formatFilterValueForOutput(value, column, effectiveFormatter)
          : value
    } else if (Array.isArray(filteredKeys)) {
      const keys = flattenKeys(filters)
      outputValue = keys.filter((originKey) => filteredKeys.includes(String(originKey)))
    } else {
      outputValue = null
    }
    currentFilters[key] = outputValue

    // 自定义输出字段：单值用单个名字；区间用 'start|end' 按位拆分。
    const field = typeof column.filter === 'object' ? column.filter?.field : undefined
    if (!field) return
    const splitAt = field.indexOf('|')
    const addField = (name: string, value: ColumnFilterValue) => {
      if (name && !(name in currentFilters)) currentFilters[name] = value
    }
    if (splitAt === -1) {
      addField(field, outputValue)
    } else if (Array.isArray(outputValue) && outputValue.length >= 2) {
      addField(field.slice(0, splitAt), outputValue[0])
      addField(field.slice(splitAt + 1), outputValue[1])
    }
  })
```

- [ ] **Step 4: 运行测试确认通过**

Run: `cd /Users/shen/Desktop/pro-design/pro-design-vue && npx tsx --test packages/components/table/__tests__/filter-field.test.ts`
Expected: 13 个测试全部 PASS。

- [ ] **Step 5: 类型检查**

Run: `cd /Users/shen/Desktop/pro-design/pro-design-vue && npx vue-tsc -p tsconfig.web.json --noEmit`
Expected: 退出码 0。

- [ ] **Step 6: Commit**

```bash
cd /Users/shen/Desktop/pro-design/pro-design-vue
git add packages/components/table/src/hooks/useFilter.ts packages/components/table/__tests__/filter-field.test.ts
git commit -m "feat(components): support custom filter output fields"
```

---

### Task 3: 更新文档与示例（含两处 skill 副本）

**Files:**
- Modify: `docs/component/table-filter.md`
- Modify: `docs/component/table.md`（列属性表 `filter` 说明）
- Modify: `docs/examples/table-filter/basic.vue`（新增示例列）
- Modify: `.codebuddy/skills/pro-design-components/docs/table-filter.md`
- Modify: `.codebuddy/skills/pro-design-components/docs/table.md`
- Modify: `.agents/skills/pro-design-components/docs/table-filter.md`
- Modify: `.agents/skills/pro-design-components/docs/table.md`
- Modify: `.codebuddy/skills/pro-design-components/demo/table.md`
- Modify: `.agents/skills/pro-design-components/demo/table.md`

- [ ] **Step 1: 更新权威过滤文档**

在 `docs/component/table-filter.md` 的"列级配置：filter"小节（第 24-43 行）追加说明与示例：

```md
### 自定义输出字段：filter.field

默认情况下过滤值对外以列 `columnKey` 为键输出。配置 `filter.field` 可改用自定义字段名，便于与后端查询参数对齐；原列 key 保留，别名作为增量字段一并输出。

```ts
// 单值：输出 { name: 'Alice', userName: 'Alice' }
filter: { fieldType: 'text', field: 'userName' }

// 区间：'start|end' 拆成两个字段
// 输出 { createdAt: [s, e], startTime: s, endTime: e }
filter: { fieldType: 'dateRange', field: 'startTime|endTime' }
```

- 单值（含多选）用一个字段名，别名值等于原列过滤值。
- 区间用 `'start|end'`（按第一个 `|` 拆分），别名值取数组前两项；非二元数组不产出区间别名。
- 别名字段复用 `dateFormatter` 格式化后的值。
- 别名与已有 key 冲突时，先写入者为准。
```

在"相关 API / 列属性"表（第 175-181 行）追加一行：

```md
| filter.field | 自定义对外输出字段名：单值为单个字段名，区间为 `'start\|end'` | `string` |
```

- [ ] **Step 2: 更新 table.md 列属性表**

在 `docs/component/table.md` 的列属性表中 `filter` 行之后，追加说明（或在该行描述末尾补充）：

```md
配置 `filter.field` 可自定义对外输出字段名：单值为一个字段名，区间用 `'start|end'` 拆成两个；原列 key 保留，别名作为增量输出，全部对外过滤出口生效。
```

- [ ] **Step 3: 更新示例**

在 `docs/examples/table-filter/basic.vue` 的列定义中，为某区间列增加 `filter: { field: 'startTime|endTime' }`，并在页面展示 `filters` 的 JSON（若已有展示则更新），使读者看到别名输出。保持示例可编译。

- [ ] **Step 4: 同步两处 skill 副本**

将 Step 1-3 的对应内容同步到：
- `.codebuddy/skills/pro-design-components/docs/table-filter.md`
- `.codebuddy/skills/pro-design-components/docs/table.md`
- `.codebuddy/skills/pro-design-components/demo/table.md`
- `.agents/skills/pro-design-components/docs/table-filter.md`
- `.agents/skills/pro-design-components/docs/table.md`
- `.agents/skills/pro-design-components/demo/table.md`

确保两处副本内容一致。

- [ ] **Step 5: 运行文档一致性测试**

Run: `cd /Users/shen/Desktop/pro-design/pro-design-vue && npx tsx --test scripts/__tests__/docsSkill.test.ts scripts/__tests__/componentDocs.test.ts`
Expected: 除已知的 2 个 `createProTableValidator` 失败（外部文档重构导致，与本功能无关）外，其余通过；两处 skill 副本一致。

- [ ] **Step 6: 全量验证**

Run: `cd /Users/shen/Desktop/pro-design/pro-design-vue && npx tsx --test packages/components/table/__tests__/*.test.ts`
Expected: 全部通过（含新增 13 个测试）。

- [ ] **Step 7: Commit**

```bash
cd /Users/shen/Desktop/pro-design/pro-design-vue
git add docs/component/table-filter.md docs/component/table.md docs/examples/table-filter/basic.vue \
  .codebuddy/skills/pro-design-components/docs/table-filter.md .codebuddy/skills/pro-design-components/docs/table.md \
  .codebuddy/skills/pro-design-components/demo/table.md \
  .agents/skills/pro-design-components/docs/table-filter.md .agents/skills/pro-design-components/docs/table.md \
  .agents/skills/pro-design-components/demo/table.md
git commit -m "docs: document custom filter output fields"
```
