/**
 * 无 DOM 的 Vue 自定义渲染器。
 *
 * 目的：在 Node 中跑**真实的 Vue 渲染管线**（组件实例创建、setup、props diff、patch、
 * 函数式组件求值、指令、provide/inject），但不付出任何 DOM/布局开销。
 * 这样测到的就是「单元格 vnode 构建 + 组件实例管理」的纯 JS 成本，
 * 也正是 surely-vue 单元格优化的核心战场。
 */
import { createRenderer } from 'vue'
import type { RendererOptions } from 'vue'

export interface NullNode {
  id: number
  type: 'element' | 'text' | 'comment'
  tag?: string
  props: Record<string, any>
  children: NullNode[]
  parent: NullNode | null
  text?: string
  // 组件会直接访问 style / DOM 方法等字段，由 createElement 动态挂上
  [key: string]: any
}

export interface NullRendererStats {
  elementsCreated: number
  textsCreated: number
  inserts: number
  removes: number
  propPatches: number
}

const EMPTY_NODES: any[] = []

export function createNullRenderer() {
  const stats: NullRendererStats = {
    elementsCreated: 0,
    textsCreated: 0,
    inserts: 0,
    removes: 0,
    propPatches: 0,
  }
  let nodeId = 0

  const makeNode = (type: NullNode['type'], extra: Partial<NullNode> = {}): NullNode => ({
    id: ++nodeId,
    type,
    props: {},
    children: [],
    parent: null,
    ...extra,
  })

  // BodyRow 会直接摸 DOM（calMaxHeight 里的 querySelectorAll、事件绑定、样式写入）。
  // 这些方法放在**共享原型**上、样式用轻量 class，避免每个元素都创建闭包/Proxy，
  // 否则测量结果会被桩本身的分配成本污染。
  const noop = () => {}
  const zeroRect = () => ({ width: 0, height: 0, top: 0, left: 0, right: 0, bottom: 0 })
  const domMethods = {
    querySelectorAll: () => EMPTY_NODES,
    querySelector: () => null,
    addEventListener: noop,
    removeEventListener: noop,
    setAttribute: noop,
    getAttribute: () => null,
    removeAttribute: noop,
    contains: () => false,
    getBoundingClientRect: zeroRect,
  }
  // 用普通对象字面量（原型仍是 Object.prototype），避免节点丢失 hasOwnProperty 等基础方法
  const elementProto: Record<string, any> = { ...domMethods }

  class FakeStyle {
    [key: string]: any
    setProperty(name: string, value: string) {
      this[name] = value
    }
    removeProperty(name: string) {
      delete this[name]
    }
  }

  const cloneNullNode = (node: NullNode): NullNode => {
    const clone = makeNode(node.type, {
      tag: node.tag,
      text: node.text,
      props: { ...node.props },
    })
    clone.children = node.children.map((child) => {
      const copied = cloneNullNode(child)
      copied.parent = clone
      return copied
    })
    return clone
  }

  const nodeOps: Omit<RendererOptions<NullNode, NullNode>, 'patchProp'> = {
    createElement: (tag) => {
      stats.elementsCreated++
      const node = makeNode('element', { tag })
      Object.setPrototypeOf(node, elementProto)
      node.style = new FakeStyle()
      return node
    },
    createText: (text) => {
      stats.textsCreated++
      return makeNode('text', { text })
    },
    createComment: (text) => makeNode('comment', { text }),
    setText: (node, text) => {
      node.text = text
    },
    setElementText: (node, text) => {
      node.children = []
      node.text = text
    },
    insert: (child, parent, anchor) => {
      stats.inserts++
      const index = anchor ? parent.children.indexOf(anchor) : -1
      if (index >= 0) parent.children.splice(index, 0, child)
      else parent.children.push(child)
      child.parent = parent
    },
    remove: (child) => {
      stats.removes++
      const parent = child.parent
      if (parent) {
        const index = parent.children.indexOf(child)
        if (index >= 0) parent.children.splice(index, 1)
        child.parent = null
      }
    },
    parentNode: (node) => node.parent,
    nextSibling: (node) => {
      const siblings = node.parent?.children
      if (!siblings) return null
      return siblings[siblings.indexOf(node) + 1] ?? null
    },
    querySelector: () => null,
    setScopeId: (node, id) => {
      node.props[id] = ''
    },
    cloneNode: cloneNullNode,
    insertStaticContent: (content, parent, anchor) => {
      const start = makeNode('element', { tag: 'static-start' })
      const end = makeNode('element', { tag: 'static-end' })
      start.text = content
      nodeOps.insert(start, parent, anchor)
      nodeOps.insert(end, parent, anchor)
      return [start, end]
    },
  }

  const patchProp = (node: NullNode, key: string, _prev: any, next: any) => {
    stats.propPatches++
    if (next === null || next === undefined) delete node.props[key]
    else node.props[key] = next
  }

  const { createApp, render } = createRenderer({ ...nodeOps, patchProp })

  const reset = () => {
    stats.elementsCreated = 0
    stats.textsCreated = 0
    stats.inserts = 0
    stats.removes = 0
    stats.propPatches = 0
  }

  return { createApp, render, stats, reset, createRoot: () => makeNode('element', { tag: 'root' }) }
}

export type NullRenderer = ReturnType<typeof createNullRenderer>
