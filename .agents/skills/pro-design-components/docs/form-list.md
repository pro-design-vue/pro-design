## ProForm - 动态表单列表与集合

表单「动态表单列表与集合」主题的 API 速查。权威示例与完整说明见根目录 `docs/component/form-list.md`。

## 动态表单列表

`formList` 用于动态增减表单项列表。增删复制配置放在对应表单项的 `fieldProps` 中，子项通过 `children` 配置。行内字段可通过 `options`、`valueEnum` 等函数拿到当前行 `rowData`；`params` 收到完整 `formData`，`request(params, index)` 的第二个参数是行索引。

## FormList 自定义渲染

通过 `fieldProps.creatorRender`、`actionRender`、`itemRender` 指定 ProForm 插槽名，可分别自定义添加按钮、行操作区和整行内容；`creator` 插槽参数为 `{ defaultDom, add, count }`，`action` 为 `{ index, action, defaultDom, record }`（`action.add/remove` 可编程增删行），`item` 为 `{ listDom, actionDom, record }`。配合 `rowTitle`、`alwaysShowItemLabel`、`isValidateList` 等配置满足复杂列表场景。

## 表单项集合 formSet

`fieldType: 'formSet'` 把多个子表单项组合为一个表单项，值为子项值按顺序组成的数组，子项通过 `children` 配置，适合「一组固定字段作为一个整体」的场景（如起止区间、省市区组合）。非 grid 模式下可用 `spaceProps` 控制子项间距。注意：子项同时注册为独立字段，提交值中会同时包含集合数组与各子项的键（如下例的 `workTime` 与 `startTime`/`endTime`）。

## 相关 API

### FormList fieldProps 配置

`fieldType: 'formList'` 时，以下配置放在该表单项的 `fieldProps` 中，子项放在 `children` 中。

| 参数                                      | 说明                                                        | 类型                                                                                                                                          | 默认值                                                      |
| ----------------------------------------- | ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| min                                       | 最少行数，达到后隐藏删除图标                                | `number`                                                                                                                                      | `0`                                                         |
| max                                       | 最多行数，达到后隐藏添加按钮和复制图标                      | `number`                                                                                                                                      | 无限制                                                      |
| creatorRecord                             | 新增行的初始值                                              | `Entity \| (() => Entity)`                                                                                                                    | `{}`                                                        |
| creatorButtonProps                        | 添加按钮配置，传 `false` 隐藏添加按钮                       | `false \| (ButtonProps & { creatorButtonText?: string; position?: 'top' \| 'bottom' })`                                                       | `{ position: 'bottom', creatorButtonText: '添加一行数据' }` |
| copyIconProps                             | 复制图标配置，传 `false` 隐藏                               | `false \| { icon?: string \| VNode; tooltipText?: string }`                                                                                   | -                                                           |
| deleteIconProps                           | 删除图标配置，传 `false` 隐藏                               | `false \| { icon?: string \| VNode; tooltipText?: string }`                                                                                   | -                                                           |
| actionGuard                               | 增删前置守卫，返回 `false` 阻止操作                         | `{ beforeAddRow?: (record, index?, count?) => boolean \| Promise<boolean>; beforeRemoveRow?: (index, count) => boolean \| Promise<boolean> }` | -                                                           |
| onAfterAdd                                | 添加完成后的回调                                            | `(record, insertIndex, count) => void`                                                                                                        | -                                                           |
| onAfterRemove                             | 删除完成后的回调                                            | `(deleteIndex: number \| number[], count) => void`                                                                                            | -                                                           |
| actionRef                                 | 获取列表操作 API（`get`/`getList`/`add`/`remove`/`move`）   | `((action: ListActionType) => void) \| { current?: ListActionType }`                                                                          | -                                                           |
| rowTitle / rowTitleStyle                  | 行标题及其样式                                              | `string` / `CSSProperties`                                                                                                                    | -                                                           |
| alwaysShowRowTitle                        | 是否每行都显示行标题                                        | `boolean`                                                                                                                                     | `true`                                                      |
| alwaysShowItemLabel                       | 是否每行都显示子表单项 label                                | `boolean`                                                                                                                                     | `false`                                                     |
| isValidateList                            | 是否校验列表非空                                            | `boolean`                                                                                                                                     | `false`                                                     |
| emptyListMessage                          | 列表为空时的校验提示                                        | `string`                                                                                                                                      | `'列表不能为空'`                                            |
| actionRender / creatorRender / itemRender | 自定义操作区/添加按钮/整行内容，值为 ProForm 插槽名或 VNode | `string \| VNode`                                                                                                                             | -                                                           |

`min` 只限制删除按钮，不会自动创建初始行；如果需要初始行，请通过 `initialValues` 提供。

通过 `actionRef` 或 `action` 插槽暴露的实例方法：

```ts
interface ListActionType {
  add: (defaultValue?: Entity, index?: number) => Promise<boolean>
  remove: (index: number | number[]) => Promise<boolean>
  get: (index: number) => Entity | undefined
  getList: () => Entity[]
  move: (from: number, to: number) => Promise<boolean>
}
```

> 由于 `items` 会经过 Vue 响应式代理，传入 Vue `Ref` 会被自动解包；`actionRef` 请使用回调或 `{ current }` 对象形式。

插槽参数：

- `creator`：`{ defaultDom, add, count }`
- `action`：`{ index, action, defaultDom, record }`
- `item`：`{ listDom, actionDom, record }`

### ProFormItemType 相关

| 参数       | 说明                                                           | 类型                                                                                                      | 默认值 |
| ---------- | -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ------ |
| children   | 表单控件，`group、formList、formSet` 下有效                    | `ProFormItemType<T, FieldType>[] \| ((formData: T, rowData?: Entity) => ProFormItemType<T, FieldType>[])` | -      |
| spaceProps | 没有开启 grid 模式时传递给 Space，仅在 `group、formSet` 中有效 | `SpaceProps`                                                                                              | -      |
