## ProForm - 值转换与 URL 同步

表单「值转换与 URL 同步」主题的 API 速查。权威示例与完整说明见根目录 `docs/component/form-value-transform.md`。

`convertValue` 在组件拿到值之前做前置转换（如后端逗号分隔字符串转数组）；`transform` 在提交时转换，返回基本类型替换原值，返回对象则用对象的键值替换原字段（如 `{ amountFen: 1250 }` 替换 `amount`）。表单级 `dateFormatter` 统一控制日期提交格式（`string`/`number`/`false`/自定义 dayjs 格式串/函数），`omitNil` 控制提交和重置时是否剔除 `null`/`undefined` 字段。

## 日期格式化 `dateFormatter`

`dateFormatter` 作用于提交、取值、校验、重置、`init` 与 `values-change` 的所有出口，支持以下形式：

| `dateFormatter`                                      | 说明                                                                                                         |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `'string'`（默认）                                   | 按字段格式输出字符串（DatePicker/RangePicker 默认 `YYYY-MM-DD`，TimePicker/TimeRangePicker 默认 `HH:mm:ss`） |
| `'number'`                                           | 输出毫秒时间戳                                                                                               |
| `false`                                              | 保留 dayjs 对象                                                                                              |
| 自定义格式串（如 `'YYYY/MM/DD'`）                    | 按 dayjs 格式串输出                                                                                          |
| 函数 `(value: Dayjs, fieldType) => string \| number` | 自定义转换                                                                                                   |

字段格式可通过 `fieldProps.format` 或 `fieldProps.valueFormat` 覆盖。

## URL 同步 `syncToUrl`

`syncToUrl` 默认关闭，开启后表单值与 `window.location.search` 双向同步（基于 `URLSearchParams` + `history.replaceState`，不依赖路由库）：

- 为 `true` 时直接读写 URL 字符串参数；
- 为函数 `(values, type: 'get' | 'set') => values` 时可自定义转换，例如 `'get'` 时把字符串转为数字、`'set'` 时把数字转为字符串；
- `syncToUrlAsImportant` 控制回显优先级：默认 `false`（`initialValues` 优先），设为 `true` 时以 URL 参数为主；
- `extraUrlParams` 在写入 URL 时附带额外参数。

```ts
<ProForm
  syncToUrl={(values, type) => ({
    ...values,
    age: type === 'get' ? Number(values.age) : String(values.age),
  })}
  syncToUrlAsImportant
  :extra-url-params="{ page: 1 }"
  :items="[{ name: 'age', title: '年龄' }]"
/>
```

## 相关 API

### ProForm Props

| 参数                     | 说明                                                 | 类型                                                                                         | 默认值     |
| ------------------------ | ---------------------------------------------------- | -------------------------------------------------------------------------------------------- | ---------- |
| date-formatter           | 日期格式化模式，支持字符串格式与函数                 | `'string' \| 'number' \| false \| string \| ((value: Dayjs, fieldType) => string \| number)` | `'string'` |
| omit-nil                 | 提交和重置时是否删除值为 `null`/`undefined` 的字段   | `boolean`                                                                                    | `true`     |
| sync-to-url              | 同步表单值到 URL 查询参数，函数可自定义 get/set 转换 | `boolean \| ((values, type: 'get' \| 'set') => values)`                                      | `false`    |
| sync-to-url-as-important | 开启 `sync-to-url` 时，回显是否以 URL 参数为主       | `boolean`                                                                                    | `false`    |
| extra-url-params         | 同步到 URL 时附带的额外参数                          | `Record<string, any>`                                                                        | -          |

### ProFormItemType 转换相关

| 参数         | 说明                                                                             | 类型                                                                                | 默认值 |
| ------------ | -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ------ |
| convertValue | 前置转化，发生在组件获得数据之前，一般是后端直接给前端的数据，有时需要精加工一下 | `(value: any, namePath: NamePath) => string \| boolean \| Record<string, any>`      | -      |
| transform    | 提交时转化，发生在提交的时候，一般来说都是吐给后端的存在数据库里的数据           | `(value: any, namePath: NamePath, allValues: any) => string \| Record<string, any>` | -      |
