/**
 * ProForm 性能基准 fixtures。
 *
 * 与 table 的 fixtures.ts 保持同样风格：构造可控规模的输入，
 * 让耗时与字段数/依赖项数的关系可测量、可比较。
 */
import type { ProFormItemType } from '../../src/type'

export function makeItems(count: number): ProFormItemType[] {
  return Array.from({ length: count }, (_, index) => {
    const item: ProFormItemType = {
      name: `field${index}`,
      title: `字段${index}`,
      fieldType: index % 3 === 0 ? 'digit' : 'text',
    }
    // 10% 的字段有嵌套 children，覆盖递归归一化。
    // transformer 遇到「自身带转换器」的项不会再递归 children，因此分组项自身不设转换器。
    const isGroup = index % 10 === 0
    if (!isGroup) {
      // 20% 的字段带 transform / convertValue，模拟真实表单的转换比例
      if (index % 5 === 0) {
        item.transform = (value: any) => String(value ?? '').trim()
      }
      if (index % 7 === 0) {
        item.convertValue = (value: any) => String(value)
      }
    }
    if (isGroup) {
      item.children = [
        { name: `field${index}.a`, fieldType: 'text', transform: (v: any) => String(v) },
        { name: `field${index}.b`, fieldType: 'digit', convertValue: (v: any) => String(v) },
      ]
    }
    return item
  })
}

export function makeValues(count: number): Record<string, any> {
  const values: Record<string, any> = {}
  for (let index = 0; index < count; index += 1) {
    values[`field${index}`] = index % 2 === 0 ? ` value${index} ` : index
  }
  return values
}

export function makeOptions(count: number): Record<string, any>[] {
  return Array.from({ length: count }, (_, index) => ({
    id: index,
    title: `选项${index}`,
    sub: [{ id: index, title: `子项${index}` }],
  }))
}

export function makeDependencyPaths(count: number): (string | number)[][] {
  return Array.from({ length: count }, (_, index) => [
    'users',
    index % 20,
    index % 3 === 0 ? 'detail.status' : 'status',
  ])
}
