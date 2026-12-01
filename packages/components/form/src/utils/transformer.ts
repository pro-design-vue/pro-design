/*
 * @Author: shen
 * @Date: 2025-09-22 15:06:55
 * @LastEditors: shen
 * @LastEditTime: 2025-09-22 15:22:46
 * @Description:
 */
import { runFunction } from '@pro-design-vue/utils'
import type { ProFormItemType, TransformerMapType } from '../type'
import covertFormName from './namePath'

function transformer(items: ProFormItemType[]) {
  const transformerMap: TransformerMapType = new Map()
  const handler = (items: ProFormItemType[]) => {
    items.forEach((item) => {
      if (item.name && (item.transform || item.convertValue)) {
        const normalizedKey = covertFormName(item.name)?.join('.')
        const handlerItem = {
          transform: item.transform,
          convertValue: item.convertValue,
        }
        transformerMap.set(normalizedKey ?? String(item.name), handlerItem)
        if (typeof item.name === 'string' && item.name !== normalizedKey) {
          transformerMap.set(item.name, handlerItem)
        }
      } else if (item.children) {
        const children = runFunction(item.children) ?? []
        handler(children)
      }
    })
  }

  handler(items)

  return transformerMap
}

export default transformer
