# Pro Design Components Skill 使用指南

`pro-design-components` 是 Pro Design Vue 仓库提供的项目级 skill，用来快速查询组件能力、选择组件，并生成符合组件约定的代码。

它是**项目级 skill，不会全局安装**。使用时从本文档下载对应工具的 zip，解压到你自己的项目根目录的 `.codebuddy/skills/` 或 `.agents/skills/` 下，不需要下载组件库源码。

## 1. 它能做什么

这个 skill 提供以下信息：

- Pro 组件的选型优先级：优先用 `pro-design-vue`，其次 `ant-design-vue`，再考虑其他三方库。
- 每个 Pro 组件的 props、events、slots、实例方法等 API 速查。
- `ProForm` 字段类型、联动配置、`formList` 选项。
- `ProTable` 的 `request`、列配置、查询表单、工具栏、虚拟滚动等配置。
- 常用导出项和类型，例如 `ProTableColumnType`、`ProFormItemType`、`ProTableExposeType`。
- `ProForm` 和 `ProTable` 的示例代码与常见用法。

它不会替你安装包、改代码或运行构建；它只提供组件知识和代码建议。

## 2. 下载并安装到你的项目

文档站提供两个压缩包：

- CodeBuddy：[下载 pro-design-components-codebuddy.zip](/skills/pro-design-components-codebuddy.zip)
- opencode：[下载 pro-design-components-opencode.zip](/skills/pro-design-components-opencode.zip)

压缩包内已经包含 `pro-design-components/` 目录。解压到对应目录后，最终路径必须是：

- CodeBuddy：`.codebuddy/skills/pro-design-components/SKILL.md`
- opencode：`.agents/skills/pro-design-components/SKILL.md`

### 2.1 CodeBuddy

在你的项目根目录执行：

```bash
mkdir -p .codebuddy/skills
unzip ~/Downloads/pro-design-components-codebuddy.zip -d .codebuddy/skills/
```

确认文件存在：

```bash
ls .codebuddy/skills/pro-design-components/SKILL.md
```

### 2.2 opencode

如果使用 opencode：

```bash
mkdir -p .agents/skills
unzip ~/Downloads/pro-design-components-opencode.zip -d .agents/skills/
```

确认文件存在：

```bash
ls .agents/skills/pro-design-components/SKILL.md
```

Windows 用户可以用图形界面把 zip 解压到项目根目录的 `.codebuddy/skills/` 或 `.agents/skills/`。你只需要安装自己实际使用的工具对应的那一份。

## 3. 在 CodeBuddy IDE 中调用

打开你的项目，然后打开对话入口：

- macOS：内联对话 `⌘ + I`，侧边栏对话 `Ctrl + ⌘ + I`
- Windows / Linux：内联对话 `Ctrl + I`，侧边栏对话 `Ctrl + Alt + I`

然后用任一方式调用 skill：

1. 在输入框输入 `/`，在列表中选择 `pro-design-components`。
2. 点击输入框左下角的 `+` 菜单，在技能入口中选择 `pro-design-components`。

> `@` 用于添加文件、代码、终端、Git 变更等上下文，不是调用 skill 的入口。

调用后直接用自然语言提问即可。如果刚解压完 skill 没有出现在列表里，重新打开对话或 IDE 工作区。

## 4. 可以怎么问

下面是一些适合交给这个 skill 的问题：

```text
ProTable 的 request 怎么配置分页和查询表单？
```

```text
ProForm 的 formList 新增、删除、复制按钮应该配在哪里？
```

```text
ProButton 支持哪些 ant-design-vue 的 props？哪些被覆盖或过滤了？
```

```text
我想做一个带二次确认的删除按钮，应该用 ProButton 还是 a-button？
```

```text
ProTable 的 ref 暴露了哪些方法？怎么手动刷新表格？
```

```text
帮我写一个 ProForm 的 JSON schema 示例，包含远程下拉数据和字段联动。
```

```text
ProConfigProvider 有哪些全局配置项？
```

提问越具体，返回越准确。例如带上组件名、目标行为、是否使用 TypeScript，会比泛泛地问“表格怎么用”更有效。

## 5. Skill 如何工作

skill 的入口文件是：

- CodeBuddy：`.codebuddy/skills/pro-design-components/SKILL.md`
- opencode：`.agents/skills/pro-design-components/SKILL.md`

它会根据问题读取相关的精简 API 文档和示例：

| 类型 | 位置 | 说明 |
| --- | --- | --- |
| 组件 API | skill 目录下的 `docs/*.md` | 每个 Pro 组件的精简 API 速查 |
| 示例 | skill 目录下的 `demo/*.md` | `ProForm`、`ProTable` 常见场景 |
| 权威文档 | 仓库根目录 `docs/component/*.md` | 官方文档站中展示的组件文档 |
| 官方示例 | 仓库根目录 `docs/examples/*.vue` | 官方文档站中展示的示例 |

如果 skill 给出的结论与源码或官方站文档冲突，以仓库源码和 `docs/component/`、`docs/examples/` 为准。

## 6. 组件约定速查

skill 会遵循以下约定：

- 所有 Pro 组件使用 `Pro*` 前缀，从 `pro-design-vue` 导入。
- 大部分 Pro 组件基于 `ant-design-vue` 4.x 扩展，但部分组件会过滤或覆盖 antd props，不能假设所有 antd prop 都能透传。
- `ProTable.request` 自动管理 loading 和 pagination。
- `ProForm.items` 是 JSON schema 数组，`fieldType` 决定字段组件。
- `ProForm.setFieldsValue(values, isMerge = true)` 默认是合并语义，与 antd Form 的覆盖语义不同。
- 通过 `ref` 调用实例方法，例如 `formRef.submit()`、`tableRef.reload()`。
- 推荐使用 Vue 3 Composition API 和 `<script setup lang="ts">`。

## 7. 维护规则

当组件 API 或示例发生变化时，必须同步更新：

1. 官方组件文档：`docs/component/*.md`
2. 官方示例：`docs/examples/*.vue`
3. CodeBuddy skill 的 API 副本：`.codebuddy/skills/pro-design-components/docs/*.md`
4. CodeBuddy skill 的示例副本：`.codebuddy/skills/pro-design-components/demo/*.md`
5. opencode skill 的对应文件：`.agents/skills/pro-design-components/`

只改其中一份会造成 AI 回答与官方文档不一致。新增组件能力时，也要确认两处 skill 与组件实现对齐。

作为使用方，当 Pro Design Vue 发布新版本文档后，回到本页面重新下载对应 zip 并解压覆盖，才能拿到最新 API 参考。

## 8. 常见问题

**调用后没有选中 skill？**

先确认已经把 zip 解压到当前项目，且 `.codebuddy/skills/pro-design-components/SKILL.md` 存在。刚解压完可以重新打开对话或 IDE 工作区，再在 `/` 列表中搜索 `pro-design-components`。

**回答与组件实际行为不一致？**

让 AI 读取组件源码或官方 `docs/component/*.md`，并检查 skill 副本是否过期。按上面的维护规则同步更新。

**是否需要在项目里安装依赖？**

skill 本身不需要安装。但在业务项目中使用组件时，仍需按组件库文档安装 `pro-design-vue`、Vue 3 和 `ant-design-vue` 等依赖。
