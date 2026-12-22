# ProTable 过滤值自定义输出字段设计

日期：2026-12-22

## 背景

区间类过滤（`dateRange` / `dateTimeRange` / `timeRange` / `digitRange`）的过滤值对外统一为二元数组 `[start, end]`（如 `createdAt: ['2024-01-01', '2024-01-31']`）。但后端接口常要求两个独立的平铺查询参数（如 `startTime` / `endTime`）。此外，单值过滤的输出 key 目前恒等于列 `columnKey`，无法与后端字段名解耦。

用户希望：列可声明一个自定义输出字段名，框架自动把过滤值以该字段名写入对外过滤状态；区间值用 `'start|end'` 形式的一对字段名拆成两个字段。

## 目标与非目标

**目标**

- 在列级 `FilterConfig` 新增可选 `field: string`：
  - 单值过滤：`field: 'userName'` → 对外多输出 `userName: <value>`。
  - 区间过滤：`field: 'startTime|endTime'` → 对外多输出 `startTime: arr[0]`、`endTime: arr[1]`。
- 所有对外过滤出口统一生效：`v-model:filters` / `update:filters`、`onFiltersChange`、`onChange` 第 2 参、`request` 第 3 参。
- 保留原列 key（`createdAt: [start, end]` 仍在），新增字段为增量，不改内部过滤逻辑与受控回写。
- 别名字段复用已按 `dateFormatter` 格式化的值，不二次格式化、不泄漏 dayjs。
- 同步更新官方文档、`.codebuddy/skills/pro-design-components` 与 `.agents/skills/pro-design-components` 的文档与示例。

**非目标**

- 不替换原列 key（不提供"只输出别名"模式）。
- 不改变内部 `filterStates` / 本地过滤 / `request` 第 1 参 `params` 的结构。
- 不新增表格级或全局级的字段映射配置；仅在列级 `filter` 声明。
- 不处理字段名与其他列 key 的"后者覆盖"语义（采用先写入者为准）。

## 决策摘要

| 主题 | 决策 |
| --- | --- |
| 配置位置 | 列级 `FilterConfig.field?: string` |
| 配置形态 | 单值用单字符串；区间用 `'start\|end'`（`\|` 分隔，取第一个 `\|` 拆二段） |
| 原列 key | 保留，别名字段为增量输出 |
| 拆分条件 | `field` 含 `\|` 且过滤值为二元数组时拆成两字段；否则整体以 `field` 为名输出 |
| 冲突处理 | 别名与已有 key 或其他别名重复时，先写入者为准，不覆盖 |
| 清除值 | 单值别名输出 `null`；区间别名因主值非数组而不产出（详见边界行为） |
| 格式化 | 复用主值已格式化结果，不重复格式化 |
| 作用出口 | 全部经 `generateFilterInfo` 的对外出口 |

## API

```ts
export interface FilterConfig<RecordType = DefaultRecordType> {
  fieldType?: FilterFieldType
  fieldProps?: Record<string, any>
  valueEnum?: ...
  defaultValue?: any
  onFilter?: FilterFn<RecordType>
  /** 自定义输出字段名：单值为单个字段名；区间用 'start|end' 形式拆成两个字段 */
  field?: string
}
```

| 位置 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `column.filter.field` | `string` | - | 自定义对外输出字段名；仅在配置了 `filter` 的列上生效 |

## 使用示例

```ts
const columns = [
  {
    title: '创建时间',
    dataIndex: 'createdAt',
    valueType: 'dateRange',
    filter: { field: 'startTime|endTime' },
  },
  {
    title: '姓名',
    dataIndex: 'name',
    filter: { fieldType: 'text', field: 'userName' },
  },
]
```

受控过滤值仍以原列 key 读写：

```ts
const filters = ref({ createdAt: ['2024-01-01', '2024-01-31'], name: 'Alice' })
```

对外出口得到（日期已按 `dateFormatter` 格式化）：

```ts
{
  createdAt: ['2024-01-01', '2024-01-31'],
  startTime: '2024-01-01',
  endTime: '2024-01-31',
  name: 'Alice',
  userName: 'Alice',
}
```

## 数据流与实现要点

唯一汇聚点是 `useFilter.ts` 的 `generateFilterInfo`（所有对外出口都基于它）：

1. 现有循环计算每个列的主输出值 `currentFilters[key]`（已格式化）。
2. 循环内追加：若 `column.filter` 为对象且配置了 `field`，解析 `field`：
   - 含 `|`：拆出 `[startField, endField]`；仅当主值（格式化后的 `currentFilters[key]`）为长度 ≥ 2 的数组时，写入 `startField = arr[0]`、`endField = arr[1]`；否则跳过。
   - 不含 `|`：写入 `currentFilters[field] = currentFilters[key]`（含 `null`）。
3. 写入前检查 `!(name in currentFilters)`，保证先写入者不被覆盖（含与其他列 key 的冲突）。
4. 不改变 `filterStates` / `filterData` / `onChange` 的 `changed` 第 3 参结构。

受影响文件：

- `packages/components/table/src/components/interface.ts`：`FilterConfig` 加 `field?: string`。
- `packages/components/table/src/hooks/useFilter.ts`：`generateFilterInfo` 注入别名字段。
- 文档与示例：`docs/component/table.md`、`table-filter.md`、`docs/examples/table-filter/*`，以及两处 skill 副本对应文件。

## 边界行为

| 场景 | 行为 |
| --- | --- |
| `field` 含 `\|` 但值是单值（非数组） | 不产出别名字段，主值仍以原列 key 输出 |
| `field` 含 `\|` 但数组长度 > 2 | 仅取前两项 |
| `field` 含多个 `\|` | 按第一个 `\|` 拆两段；第二段保留剩余内容（如 `a\|b\|c` → `a` 与 `b\|c`） |
| 过滤清除（`null`） | 单值别名输出 `null`；区间因主值非数组，不产出别名字段 |
| 别名字段名与列 key / 其他别名冲突 | 先写入者为准，跳过后续 |
| 多选数组整体别名（`field` 不含 `\|`） | 以数组整体作为别名值输出 |
| 旧版 `filters` 列表列配置 `field` | 以解析出的 key 数组作为别名值输出 |

## 测试计划

在 `packages/components/table/__tests__/` 新增 `filter-field.test.ts`，覆盖：

- 单值别名输出（text / select）
- 区间拆分（dateRange 字符串 / digitRange 数字）
- 清除时 `null` 语义
- 含 `|` 但非数组值时跳过
- 多 `|` 拆分行为
- 字段名冲突不覆盖
- 多选数组整体别名
- 与 `dateFormatter='number'` / 函数组合时别名取已格式化值
- 经 `v-model:filters` / `onFiltersChange` / `onChange` / `request` 出口均含别名

## 风险与兼容

- 纯新增可选配置，不破坏现有行为；未配置 `field` 的列输出完全不变。
- 别名增加了 `TableFilters` 的键数量；受控回写时用户若整体替换 filters，需保留别名键或依赖框架重新生成（框架每次 emit 都重新生成完整 map，故正常 v-model 流程不受影响）。
