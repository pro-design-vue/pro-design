# Play 动态组件路由改造设计

- 日期：2026-12-02
- 状态：待实现
- 范围：`play` 应用

## 背景

当前 `play` 应用只有两条静态路由：`/` 和 `/form`，分别渲染手写页面 `HomeView.vue` 与 `FormPlayground.vue`。新增组件或示例时必须手工维护路由和导航，无法覆盖仓库中已有的全部组件示例。

`docs/examples/<component>/<example>.vue` 已经按组件目录组织，覆盖全部组件示例，并且文件名稳定。Vite 的 `import.meta.glob` 可以在构建时扫描这些文件并生成懒加载模块，适合作为 play 动态路由和菜单的统一数据源。

## 目标

1. 删除旧的 `/`、`/form` 路由入口，play 只保留组件示例路由。
2. 根据 `docs/examples` 自动生成所有组件路由。
3. 自动生成左侧组件/示例导航菜单。
4. 新增或删除示例文件后，不需要手工修改路由和菜单。
5. 示例组件使用懒加载，避免一次性加载全部示例。

## 非目标

1. 不修改 `docs` 站点的 VitePress 路由和菜单。
2. 不重构组件包导出结构。
3. 不修改 `docs/examples` 中的示例内容。
4. 不保留旧的 Playground 页面入口。

## 数据源与数据模型

唯一数据源为：

```text
docs/examples/<component>/<example>.vue
```

通过 `import.meta.glob('../../docs/examples/**/*.vue')` 扫描得到模块映射，再解析为统一元数据：

```ts
interface ComponentRouteMeta {
  key: string
  title: string
  examples: Array<{
    key: string
    title: string
    loader: () => Promise<unknown>
  }>
}
```

规则：

- `componentKey` 取 `docs/examples` 下的第一层目录名，例如 `table`。
- `exampleKey` 取 `.vue` 文件名，例如 `search`。
- 示例标题由文件名转换成可读文本，例如 `basic` -> `Basic`，`custom-style` -> `Custom Style`。
- 组件标题在 play 内维护映射表，例如 `table` -> `ProTable 高级表格`。
- 映射表缺失时回退到 `componentKey`，不阻断路由生成。
- 隐藏文件、目录以外的文件和无法解析路径的文件跳过。

## 路由结构

| 路径 | 页面 | 说明 |
| --- | --- | --- |
| `/` | `redirect` | 重定向到第一个组件页 |
| `/components/:component` | 组件首页 | 展示该组件下所有示例入口，并默认渲染第一个示例 |
| `/components/:component/:example` | 示例页 | 懒加载并渲染对应示例 |
| `/:pathMatch(.*)*` | 404/回退页 | 提示路由不存在，提供返回组件列表入口 |

路由元信息：

- `componentKey`
- `exampleKey`
- `title`
- 用于菜单高亮的归属信息

非法 `component` 或 `example` 不抛异常，统一进入 404/回退页。

## 页面与模块设计

### `play/src/router/componentRoutes.ts`

职责：

- 调用 `import.meta.glob` 扫描示例。
- 解析路径并生成 `componentRoutes` 和 `componentMenu`。
- 导出组件标题映射和工具函数。

不负责渲染 UI，不直接依赖具体示例组件。

### `play/src/router/index.ts`

职责：

- 使用 `componentRoutes.ts` 生成的对象创建 Vue Router 实例。
- 配置根路由重定向、组件首页、示例页和兜底路由。
- 删除旧 `/`、`/form` 路由。

### `play/src/views/ComponentHomeView.vue`

职责：

- 根据 `route.params.component` 查找组件元数据。
- 展示组件标题和示例列表。
- 默认展示该组件第一个示例。
- 组件不存在时展示空状态。

### `play/src/views/ExampleView.vue`

职责：

- 根据 `component` 和 `example` 查找示例 loader。
- 使用 `defineAsyncComponent` 懒加载示例。
- 示例加载失败时展示错误状态。
- 示例不存在时展示 404 状态。

### `play/src/components/ComponentMenu.vue`

职责：

- 使用同一份 `componentMenu` 元数据渲染左侧菜单。
- 组件作为一级菜单，示例作为二级菜单。
- 使用 `RouterLink` 的 active class 做高亮。
- 菜单可滚动，组件名过长时省略显示。

### `play/src/App.vue`

职责：

- 作为统一布局壳：左侧 `ComponentMenu`，右侧 `RouterView`。
- 不再承载旧首页逻辑。

## 别名与示例运行

`docs/examples` 中的示例普遍从 `pro-design-vue` 导入组件。`play/vite.config.ts` 当前没有该别名，需补充：

```text
pro-design-vue -> packages/pro-design-vue/index.ts
```

保留现有 `@` 别名、Less 变量和 dev server 配置不变。

## 错误处理

1. 扫描结果为空：显示“暂无示例”，不抛出启动错误。
2. 路由中的组件不存在：进入 404/回退页。
3. 路由中的示例不存在：进入 404/回退页。
4. 示例 loader 加载失败：`ExampleView.vue` 捕获异步组件错误并展示错误提示。
5. 标题映射缺失：回退到 key 的可读文本。

## 验证计划

1. `pnpm typecheck`
2. `pnpm lint`
3. `pnpm docs:build`
4. 启动 play dev server，验证：
   - `/` 自动跳转到第一个组件页
   - 每个组件目录下至少有一个可访问示例
   - 左侧菜单包含所有组件和示例
   - 点击示例菜单能正确渲染
   - 非法路径进入 404/回退页
5. 使用 Playwright 抽查 `table`、`form`、`button`、`query-filter` 等路由。
6. 执行 play 构建，确认动态 glob 分包正常。

## 风险与取舍

1. `import.meta.glob` 依赖 Vite 构建时静态分析，新增示例后需要重启或等待 dev server 热更新。
2. 示例标题默认来自文件名，中文可读性依赖本地标题映射表。
3. `docs/examples` 中的示例面向 VitePress，少数示例可能依赖文档站点特定样式；play 中只保证功能路由可访问，不追求与文档站视觉完全一致。
4. 删除旧页面入口后，原有 `/` 和 `/form` 不再可用，这是本次明确目标。

## 验收标准

- `play/src/router/index.ts` 中不再手写组件示例路由。
- 新增一个 `docs/examples/<component>/<example>.vue` 后，play 自动生成对应菜单和路由。
- 所有 `docs/examples` 下的组件示例均可通过动态路由访问。
- 左侧菜单由同一份动态元数据生成。
- `pro-design-vue` 示例导入在 play 中可正常解析。
- 验证命令全部通过，Playwright 抽查无运行时错误。
