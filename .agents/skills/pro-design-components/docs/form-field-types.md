## ProForm - 字段类型与上传

表单「字段类型与上传」主题的 API 速查。权威示例与完整说明见根目录 `docs/component/form-field-types.md`。

`fieldType` 决定表单项渲染的控件。除基础示例中的文本、数字、日期、下拉、级联、树选择外，还支持密码、数字区间、颜色、时间、时间区间、复选、复选组、单选组、开关、滑动条、评分等类型；`select` 可用 `valueEnum` 配置选项。完整类型见 [fieldType 列表](#fieldtype-列表)。

## 上传

`uploadButton`、`uploadDragger`、`uploadPicture`、`uploadPictureList` 四种上传类型，值为文件列表（`uploadPicture` 为图片地址）。通过 `fieldProps.customRequest` 接管上传逻辑，返回 `{ success, data }`（`uploadPicture` 返回 `{ url }`）；`uploadPicture` 默认 `isCropper: true` 会先弹出裁剪框。

## fieldType 列表

fieldType 是 ProForm 的灵魂，ProForm 会根据 fieldType 来映射成不同的表单项。以下是支持的常见表单项：

| fieldType           | 枚举                               | 说明             |
| ------------------- | ---------------------------------- | ---------------- |
| `text`              | `ProFieldType.TEXT`                | 文本框           |
| `color`             | `ProFieldType.COLOR`               | 颜色选择器       |
| `password`          | `ProFieldType.PASSWORD`            | 密码输入框       |
| `digit`             | `ProFieldType.DIGIT`               | 数字输入框       |
| `digitRange`        | `ProFieldType.DIGIT_RANGE`         | 数字区间输入框   |
| `select`            | `ProFieldType.SELECT`              | 下拉框           |
| `treeSelect`        | `ProFieldType.TREE_SELECT`         | 树形下拉框       |
| `cascader`          | `ProFieldType.CASCADER`            | 级联选择器       |
| `textarea`          | `ProFieldType.TEXTAREA`            | 文本域           |
| `checkbox`          | `ProFieldType.CHECKBOX`            | 多选框           |
| `checkboxGroup`     | `ProFieldType.CHECKBOX_GROUP`      | 多选框组         |
| `radioGroup`        | `ProFieldType.RADIO_GROUP`         | 单选框组         |
| `switch`            | `ProFieldType.SWITCH`              | 开关             |
| `slider`            | `ProFieldType.SLIDER`              | 滑动输入条       |
| `rate`              | `ProFieldType.RATE`                | 星级组件         |
| `date`              | `ProFieldType.DATE`                | 日期             |
| `dateRange`         | `ProFieldType.DATE_RANGE`          | 日期区间         |
| `time`              | `ProFieldType.TIME`                | 时间             |
| `timeRange`         | `ProFieldType.TIME_RANGE`          | 时间区间         |
| `uploadButton`      | `ProFieldType.UPLOAD_BUTTON`       | 上传（按钮）     |
| `uploadDragger`     | `ProFieldType.UPLOAD_DRAGGER`      | 上传（拖拽）     |
| `uploadPicture`     | `ProFieldType.UPLOAD_PICTURE`      | 上传（图片）     |
| `uploadPictureList` | `ProFieldType.UPLOAD_PICTURE_LIST` | 上传（图片列表） |
| `group`             | `ProFieldType.GROUP`               | 分组             |
| `divider`           | `ProFieldType.DIVIDER`             | 分隔线           |
| `formSet`           | `ProFieldType.FORM_SET`            | 表单集合         |
| `formList`          | `ProFieldType.FORM_LIST`           | 表单列表         |
| `editableTable`     | `ProFieldType.EDITABLE_TABLE`      | 可编辑表格       |

## 相关 API

### ProFormItemType 字段相关

| 参数       | 说明                                                                                               | 类型                                                                                                                                                                       | 默认值              |
| ---------- | -------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| fieldType  | 表单项渲染方式，可自定义 fieldType                                                                 | [`ProFieldType`](#fieldtype-列表)                                                                                                                                          | `ProFieldType.TEXT` |
| options    | 部分表单项支持，select、checkboxGroud、radioGroup、treeSelect 等                                   | `(string \| number \| RequestOptionsType)[] \| ((formData: T, rowData?: Entity) => (string \| number \| RequestOptionsType)[])`                                            | -                   |
| valueEnum  | 部分表单项支持，支持 object 和 Map，Map 是支持其他基础类型作为 key                                 | `((formData: T, rowData?: Entity) => ProValueEnumObj \| ProValueEnumMap) \| ProValueEnumObj \| ProValueEnumMap`                                                            | -                   |
| request    | 部分表单项支持，从网络获取 `options` 数据                                                          | `(params: U, index?: number) => Promise<(string \| number \| RequestOptionsType)[] \| { success: true; total: number; data: (string \| number \| RequestOptionsType)[] }>` | -                   |
| params     | 用于 request 查询的额外参数，改变了会触发重新加载；函数中收到完整 `formData`，不直接收到 `rowData` | `((formData: T) => Record<string, any>) \| Record<string, any>`                                                                                                            | -                   |
| fieldProps | Field 的额外属性，不同 Field 值不同                                                                | `((formData: T, action: ProFormActionType, rowData?: Entity) => Record<string, any>) \| Record<string, any>`                                                               | -                   |
