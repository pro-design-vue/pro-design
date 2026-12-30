---
title: ProStepsForm 分步表单
outline: deep
---

# ProStepsForm 分步表单

ProStepsForm 通过 Provider 来管理子表单的数据，每个子表单都是完整的数据，在 ProStepsForm 组合成最后的数据。同时自带了一个进度条和管理进度条的相关 API.

## 使用演示

### 基本使用

:::demo

steps-form/basic

:::

### 垂直模式

:::demo

steps-form/vertical

:::

### 分步弹窗

:::demo

steps-form/modal

:::

### 受控步骤与校验拦截

通过 `current` 配合 `@current-change` 受控当前步骤；外部按钮可直接切换步骤（不经过校验）。每步 `formProps.onFinish` 返回假值会阻止进入下一步；最后一步返回真值触发整体 `finish`，参数为各步提交值的合并对象。

:::demo

steps-form/controlled

:::

## API

ProStepsForm 提供了与 [ProForm](./form.md) 相同的 API，以下的是 ProStepsForm 独有的 API，同时 `ProForm` 也支持以下 API。

### Props

| 参数            | 说明                                                                                                                   | 类型                                        | 默认值 |
| --------------- | ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- | ------ |
| current         | 当前表单的步骤数，从 `0` 开始；受控模式需配合 `@current-change` 使用                                                   | `number`                                    | 0      |
| steps           | 配置分步内容，与[Ant Design Vue Step](https://www.antdv.com/components/steps-cn#steps-step) 相同。额外支持配置每步的 `FormProps` | `(StepProps & { formProps?: BaseFormProps })[]` | `[]`   |
| items           | 表单的定义，分步表单，需要使用 json 数组来生成多个表单                                                                 | `ProFormItemType[][]`                       | `[]`   |
| steps-props     | 分步表单步骤条的配置，与[Ant Design Vue Steps](https://www.antdv.com/components/steps-cn#steps) 相同                             | `StepsProps`                                | -      |
| container-style | 分步表单容器样式                                                                                                       | `CSSProperties`                             | -      |

### Events

| 事件名         | 说明                                                                                  | 类型                                           |
| -------------- | ------------------------------------------------------------------------------------- | ---------------------------------------------- |
| current-change | current 发生改变的事件                                                                | `(current: number) => void`                    |
| finish         | 表单最后一步提交成功触发，如果返回`true` 就会自动重置表单（包括`StepsForm` 变回第一步） | `(values: T) => Promise<void \| boolean>`       |
| init           | 表单初始化后回调事件                                                                  | `(values: any, action: ProFormActionType) => void` |
| reset          | 表单重置后回调（组件无重置按钮，由 `action.reset()` 触发）                            | `(formData: T) => void`                        |
| finish-failed  | 提交表单且数据验证失败后回调，参数为原始错误                                          | `(error: any) => void`                         |
| values-change  | 表单字段值变化时的回调                                                                | `(changedValues: Partial<T>, values: T) => void` |
| loading-change | 加载动画变化后的回调事件                                                              | `(loading: boolean) => void`                   |

以上表单事件（`finish` 除外）按步骤触发：每一步的表单都会触发自己的 `init`/`values-change` 等事件；`finish` 仅在最后一步提交成功后触发一次。

### Slots

字段级插槽会透传给每一步的表单；`submitter` 插槽与 `submitter.render` 均支持自定义按钮区（参数为 `{ props, action, defaultDoms }`），`submitter.render === false` 可隐藏内置按钮。其余按钮区配置支持 `submitter.submitButtonProps` / `resetButtonProps` / `teleport`。

### Methods

通过 `ref` 调用：

| 名称         | 说明                                                                                     | 类型                  |
| ------------ | ---------------------------------------------------------------------------------------- | --------------------- |
| formArrayRef | 所有步骤的表单实例数组，可单独操作某一步（如 `formArrayRef[1].setFieldsValue(...)`）     | `ProFormActionType[]` |

其余方法与 [ProForm](./form.md) 一致（`getFieldValue`、`setFieldsValue`、`validateFields`、`reset`、`submit` 等），作用于**当前步骤**的表单。

### 行为说明

- 每步「下一步」先校验当前步骤，通过后执行该步 `formProps.onFinish`：返回真值进入下一步；未配置 `onFinish` 时直接进入下一步；返回假值停留当前步。
- 最后一步按钮为「提交」，该步 `onFinish` 返回真值后触发整体 `finish`，并自动重置所有步骤、回到第一步。只有一步时直接显示「提交」。
- 各步提交值按步骤 `formProps.name`（缺省为步骤索引）合并为一个对象传给 `finish`。
- `steps-props.onChange` 不生效（步骤切换由组件接管）；受控当前步骤请使用 `current` + `@current-change`。
- 步骤条宽度上限为 `min(步骤数 × 320, 1160)` px；`steps-props.direction="vertical"` 时步骤条在左、表单在右。

