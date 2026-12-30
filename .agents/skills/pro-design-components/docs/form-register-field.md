## ProForm - 注册字段

表单「注册字段」主题的 API 速查。权威示例与完整说明见根目录 `docs/component/form-register-field.md`。

跨表单复用控件时用 `registerField(fieldType, Component)` 全局注册，之后像内置字段一样通过 `fieldType` 使用；单表单内用 `renderFormItem`（见 `docs/form-custom-render.md`）。kebab-case 与 camelCase 归一为同一键，同类型重复注册覆盖旧实现并返回仅注销本次注册的句柄。覆盖内置字段会在开发态告警，注销后自动恢复内置实现；未知 `fieldType` 在开发态告警并回退 `text`；动态注册触发响应式重新分派。

自定义字段组件注入 `Form.useInjectFormItemContext()` 并调用 `onFieldChange` 接入校验；支持只读时接收 `readonly` / `readonlyProps` 并渲染 `ProFieldReadonly`。完整示例见 `docs/examples/form/register-field.vue`。

## 作用域隔离

默认全局注册表供 `ProForm` 使用；`createFieldRegistry()` 创建互不影响的注册表实例，适合微前端子应用或单元测试隔离。`getFieldComponent` 读取 `customFieldMap.value` 建立响应式依赖；`resolveFieldComponent` 在自定义与内置均未命中时兜底为内置 `text`。

```ts
import { createFieldRegistry } from 'pro-design-vue'
import type { FieldRegistry } from 'pro-design-vue'

const registry: FieldRegistry = createFieldRegistry()
const dispose = registry.registerField('isolated-field', MyField)
registry.getFieldComponent('isolatedField') // MyField
dispose()
```

## 相关 API

### 字段注册 API

| 参数                  | 说明                                                                                                                 | 类型                                                                 |
| --------------------- | -------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| registerField         | 全局注册自定义字段；同类型重复注册会覆盖，返回仅注销本次注册的句柄；覆盖内置字段时开发态告警，注销后自动恢复内置实现 | `(customFieldType: string, fieldComponent: Component) => () => void` |
| unregisterField       | 按字段类型注销自定义字段并恢复内置实现，内置字段永不被删除                                                           | `(customFieldType: string) => void`                                  |
| createFieldRegistry   | 创建作用域隔离的字段注册表                                                                                           | `() => FieldRegistry`                                                |
| getFieldComponent     | 查询当前生效字段（自定义 → 内置，不含兜底），会建立响应式依赖                                                        | `(fieldType: string) => Component \| undefined`                      |
| resolveFieldComponent | 解析当前生效字段，兜底为内置 `text`                                                                                  | `(fieldType: string) => Component \| undefined`                      |

### FieldRegistry

| 属性                  | 说明                                        | 类型                                                                 |
| --------------------- | ------------------------------------------- | -------------------------------------------------------------------- |
| customFieldMap        | 响应式的自定义字段表（规范键 → 组件）       | `ShallowRef<Record<string, Component>>`                              |
| registerField         | 注册自定义字段并返回注销句柄                | `(customFieldType: string, fieldComponent: Component) => () => void` |
| unregisterField       | 注销自定义字段并恢复内置实现                | `(customFieldType: string) => void`                                  |
| getFieldComponent     | 查询当前生效字段（自定义 → 内置，不含兜底） | `(fieldType: string) => Component \| undefined`                      |
| resolveFieldComponent | 解析当前生效字段，兜底为内置 `text`         | `(fieldType: string) => Component \| undefined`                      |
