# valueType 展示视觉优化设计

## 背景

valueType 全量示例文档上线后，用户反馈几处只读展示的视觉问题：

- `indexBorder` 边框生硬，且示例中相邻索引列可读成“11 / 22”。
- `color` 色块太小、边框太淡。
- `rate` 只读星级很大，整体左右外边距过宽。
- `slider` 使用禁用 Slider，灰色滑块且看不出值。
- `image` 缩略图 hover 文案被压成 `...`，希望只显示眼睛图标。
- `jsonCode` 示例没有体现自动行高能力。

同时用户询问 valueType 渲染值是否支持 `ellipsis` 和 `tooltip`。已确认：外层 `ellipsis` 对 string/VNode 都会裁剪，但 VNode 没有真正文字省略；`tooltipTitle` 对 string 类展示正常，对 VNode 类常回退为原始值或空。该问题单独列为后续子项目，本设计不处理。

## 目标

本轮只做 A：valueType 展示视觉优化。

- 修正 `indexBorder`、`color`、`rate`、`slider`、`image` 的只读展示。
- 修正示例中的索引列展示和 `jsonCode` 自动行高演示。
- 保持改动集中在 `valueType.ts` 的 VNode props/style，不改单元格 padding、不改主题样式。
- 同步测试、示例和两处 skill。

## 非目标

1. 不改 `ellipsis` / `tooltip` 的兼容逻辑；这是后续子项目 B。
2. 不实现 `dateTime`、自定义日期格式；这是后续子项目 C。
3. 不改表格单元格左右 padding。
4. 不新增 `table.less` 类名或主题变量。
5. 不改搜索、编辑、`fieldType`、`copy`、内建序号列行为。
6. 不改 image 预览弹窗工具栏，只改缩略图 hover 遮罩。

## 展示规则

### indexBorder

从当前灰色方框改为浅蓝 pill：

- `display: inline-flex`
- `align-items: center`
- `justify-content: center`
- `minWidth: 28px`
- `height: 24px`
- `padding: 0 8px`
- `border: 1px solid #91caff`
- `background: #e6f4ff`
- `color: #1677ff`
- `borderRadius: 6px`
- `fontWeight: 600`
- `lineHeight: 1`

### color

色块从 14×14 改为 18×18：

- `width: 18px`
- `height: 18px`
- `borderRadius: 4px`
- `border: 1px solid rgba(0, 0, 0, 0.18)`
- `boxShadow: 0 1px 3px rgba(0, 0, 0, 0.18)`

色值文字保留，间距保持 8px。

### rate

只读 `Rate` 仍在 `valueType.ts` 中渲染，但传入内联样式：

```ts
{
  fontSize: 16,
  lineHeight: 1,
  margin: 0,
}
```

不改 `allowHalf` 与 `disabled`。不新增 CSS 类。

### slider

不再返回禁用的 `Slider` 组件。改为一个只读 VNode：

- 外层 `span`：`display: inline-flex; alignItems: center; gap: 8px`
- 进度条：`width: 96px; height: 6px; background: #f5f5f5; borderRadius: 3px; overflow: hidden`
- 已完成部分：`width: ${number}%; height: 100%; background: #1677ff`
- 数值文本：显示 `number`，颜色 `#1677ff`，字重 600

值超出 0~100 时按 antd Progress 习惯裁剪到 0~100 用于进度条宽度，但数值文本仍显示原始 number。

### image

`Image` 新增顶层 `previewMask` prop（不是 `preview` 配置内的字段），内容为返回眼睛图标 VNode 的函数：

- 使用 `@ant-design/icons-vue` 的 `EyeOutlined`
- 遮罩保持半透明黑底、白色图标居中
- 不显示 antd 默认 hover 文案
- 预览弹窗工具栏保持默认

## 示例调整

文件：`docs/examples/table/value-type.vue`

- 删除“无 dataIndex 索引”列，避免与 `index`、`indexBorder` 并列后读成“11 / 22”。
- 保留 `index` 与 `indexBorder` 两列，用列标题区分。
- `jsonCode` 列增加 `autoHeight: true`，展示自动行高能力。
- 不删除文档中对“index 不需要 dataIndex”的文字说明。

## 实现要点

文件：`packages/components/table/src/utils/valueType.ts`

- `indexBorder` 替换内联样式。
- `color` 替换色块样式。
- `rate` 给 `Rate` 传 `style`。
- `slider` 改为自定义 VNode，不再返回 `Slider`。
- `image` 给 `Image` 的 `preview` 传 `previewMask`。
- 新增 `EyeOutlined` import。

保持 `formatWithValueType` 的签名和上下文不变。

## 测试计划

更新 `packages/components/table/__tests__/value-type.test.ts`：

- `indexBorder` 的浅蓝 pill 样式断言。
- `color` 的 18×18、边框、阴影断言。
- `rate` VNode 的 `style.fontSize === 16`、`style.margin === 0`。
- `slider` 不再断言类型为 `Slider`，改为断言其为 `span`，并包含进度条与数值。
- `image` VNode 的 `preview.previewMask` 存在。

回归命令：

- `pnpm test:unit`
- `pnpm lint`
- `pnpm typecheck`
- `pnpm build`
- `pnpm docs:build`

## 文档与示例

需要同步：

- `docs/examples/table/value-type.vue`：删列、`jsonCode` 加 `autoHeight`。
- `docs/component/table.md`：补充视觉调整后的说明，尤其是 `slider` 只读样式和 `image` hover 仅眼睛图标。
- `.codebuddy/skills/pro-design-components/docs/table.md`
- `.codebuddy/skills/pro-design-components/demo/table.md`
- `.agents/skills/pro-design-components/docs/table.md`
- `.agents/skills/pro-design-components/demo/table.md`

文档需明确本轮没有修改单元格 padding；Rate 的边距收紧只作用于 valueType 的只读星级。

## 后续子项目

- 子项目 B：valueType 与 `ellipsis` / `tooltip` 的兼容能力与文档。
- 子项目 C：`dateTime`、自定义日期格式与 string/Date 输入支持。
