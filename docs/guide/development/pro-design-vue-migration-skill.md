---
outline: deep
---

# 1.x → 2.0 升级 Skill 使用指南

`pro-design-vue-migration` 是 Pro Design Vue 仓库提供的项目级 skill，用来辅助 AI 扫描 1.x 已移除/改名的 API、按对照表逐项改造，并在升级后完成验证。

它是**项目级 skill，不会全局安装**。从本文档下载对应工具的 zip，解压到你自己的项目根目录的 `.codebuddy/skills/` 或 `.agents/skills/` 下，不需要下载组件库源码。

与 [pro-design-components Skill](/guide/development/pro-design-components-skill) 分工不同：日常查询组件 API 使用 `pro-design-components`，从 1.x（`<=1.6.1`）升级到 `2.0.0` 时使用 `pro-design-vue-migration`。

## 下载

- CodeBuddy：[下载 pro-design-vue-migration-codebuddy.zip](/skills/pro-design-vue-migration-codebuddy.zip)
- opencode：[下载 pro-design-vue-migration-opencode.zip](/skills/pro-design-vue-migration-opencode.zip)

压缩包内已经包含 `pro-design-vue-migration/` 目录。解压到对应目录后，最终路径必须是：

- CodeBuddy：`.codebuddy/skills/pro-design-vue-migration/SKILL.md`
- opencode：`.agents/skills/pro-design-vue-migration/SKILL.md`

```sh
# CodeBuddy
unzip ~/Downloads/pro-design-vue-migration-codebuddy.zip -d .codebuddy/skills/

# opencode
unzip ~/Downloads/pro-design-vue-migration-opencode.zip -d .agents/skills/
```

Windows 用户可以用图形界面把 zip 解压到项目根目录的 `.codebuddy/skills/` 或 `.agents/skills/`；只需安装自己实际使用的工具对应的那一份。

## 使用方式

在对话中触发升级任务，例如「把项目的 pro-design-vue 从 1.6.1 升级到 2.0.0」或「扫描项目里所有 1.x 已移除的 API」，AI 会按 `SKILL.md` 的工作流执行：

1. 按 `references/scan-rules.md` 的 ripgrep 规则扫描源码，列出命中的文件与行号。
2. 按 `references/migration-table.md` 查替换方案，标记需要人工确认的语义变更。
3. 按依赖顺序改造，并将 `package.json` 依赖更新为 `pro-design-vue@^2.0.0`（peer 依赖 `ant-design-vue@^4.2.0`、`vue@^3.5.0`）。
4. 按 `references/verify-checklist.md` 完成类型检查、单测与关键页面回归，并复扫确认零命中。

在 CodeBuddy 中可通过 `/` 列表选择 `pro-design-vue-migration`，或在技能入口中选择；首次解压后如未出现在列表，重新打开对话或 IDE 工作区即可。

## 配套资料

- [从 1.x 迁移到 2.0（完整迁移表与升级步骤）](/guide/advanced/migration-v2)
- [1.x（1.6.1）文档归档](https://pro-design.shene.org.cn/v1/)
