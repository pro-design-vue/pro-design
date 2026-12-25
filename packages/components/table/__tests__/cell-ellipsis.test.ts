import assert from 'node:assert/strict'
import test from 'node:test'

import { hasCellEllipsis } from '../src/components/Body/cellEllipsis'

type FakeElement = Record<string, any>

// 浏览器环境里由 Range / getComputedStyle 提供的数据，这里用假元素模拟
let rangeWidth = 0
let rangeHeight = 0
const computedStyles = new Map<FakeElement, Record<string, string>>()

const createElement = (props: FakeElement = {}): FakeElement => {
  const element: FakeElement = {
    childNodes: [],
    offsetWidth: 148,
    scrollWidth: 148,
    clientWidth: 148,
    offsetHeight: 44,
    scrollHeight: 44,
    clientHeight: 44,
    ...props,
  }
  computedStyles.set(element, {
    paddingLeft: element.paddingLeft ?? '8px',
    paddingRight: element.paddingRight ?? '8px',
    paddingTop: element.paddingTop ?? '0px',
    paddingBottom: element.paddingBottom ?? '0px',
    overflowX: element.overflowX ?? 'visible',
    overflowY: element.overflowY ?? 'visible',
    textOverflow: element.textOverflow ?? 'ellipsis',
    webkitLineClamp: element.webkitLineClamp ?? 'none',
  })
  element.querySelectorAll = () => element.children ?? []
  return element
}

test.before(() => {
  ;(globalThis as any).document = {
    createRange: () => ({
      setStart() {},
      setEnd() {},
      getBoundingClientRect: () => ({ width: rangeWidth, height: rangeHeight }),
    }),
  }
  ;(globalThis as any).window = {
    getComputedStyle: (element: FakeElement) => computedStyles.get(element),
  }
})

test.beforeEach(() => {
  rangeHeight = 0
})

test('文本横向溢出时判定为省略', () => {
  rangeWidth = 546
  assert.equal(hasCellEllipsis(createElement() as any), true)
})

test('文本未溢出时不判定为省略', () => {
  rangeWidth = 98
  assert.equal(hasCellEllipsis(createElement() as any), false)
})

test('内容宽度超出节点宽度时判定为省略', () => {
  rangeWidth = 98
  assert.equal(hasCellEllipsis(createElement({ scrollWidth: 562 }) as any), true)
})

test('图标复制时文本在子容器内被裁切，即使溢出小于图标宽度也判定为省略', () => {
  // 文本完整宽度 98 + 内边距 16 未超过 148，原有比较判定为未溢出，但文本容器本身已被裁掉 7px
  rangeWidth = 98
  const cell = createElement({
    children: [createElement({ clientWidth: 91, scrollWidth: 98, overflowX: 'hidden' })],
  })
  assert.equal(hasCellEllipsis(cell as any), true)
})

test('图标复制时文本未被裁切则不判定为省略', () => {
  rangeWidth = 98
  const cell = createElement({
    children: [createElement({ clientWidth: 102, scrollWidth: 98, overflowX: 'hidden' })],
  })
  assert.equal(hasCellEllipsis(cell as any), false)
})

test('子元素内容溢出但未裁切（如溢出显示的徽标）时不判定为省略', () => {
  rangeWidth = 98
  const cell = createElement({
    children: [createElement({ clientWidth: 20, scrollWidth: 30, overflowX: 'visible' })],
  })
  assert.equal(hasCellEllipsis(cell as any), false)
})

test('子元素为被裁切的非文本内容（如图片）时不判定为省略', () => {
  rangeWidth = 98
  const cell = createElement({
    children: [
      createElement({
        clientWidth: 20,
        scrollWidth: 60,
        overflowX: 'hidden',
        textOverflow: 'clip',
      }),
    ],
  })
  assert.equal(hasCellEllipsis(cell as any), false)
})

test('子元素为内部滚动容器时不判定为省略', () => {
  rangeWidth = 98
  const cell = createElement({
    children: [createElement({ clientWidth: 100, scrollWidth: 300, overflowX: 'auto' })],
  })
  assert.equal(hasCellEllipsis(cell as any), false)
})

test('子元素仅溢出 1px 以内时视为未裁切，避免小数像素取整造成误判', () => {
  rangeWidth = 98
  const cell = createElement({
    children: [createElement({ clientWidth: 97, scrollWidth: 98, overflowX: 'hidden' })],
  })
  assert.equal(hasCellEllipsis(cell as any), false)
})

test('多行省略文本纵向溢出时判定为省略', () => {
  rangeWidth = 98
  rangeHeight = 90
  const cell = createElement({
    webkitLineClamp: '2',
    overflowY: 'hidden',
    scrollHeight: 90,
    clientHeight: 44,
  })
  assert.equal(hasCellEllipsis(cell as any), true)
})

test('多行省略文本未超出行数时不判定为省略', () => {
  rangeWidth = 98
  rangeHeight = 40
  const cell = createElement({
    webkitLineClamp: '2',
    overflowY: 'hidden',
    scrollHeight: 44,
    clientHeight: 44,
  })
  assert.equal(hasCellEllipsis(cell as any), false)
})

test('图标复制场景下多行省略发生在文本子容器时判定为省略', () => {
  rangeWidth = 98
  rangeHeight = 40
  const cell = createElement({
    children: [
      createElement({
        webkitLineClamp: '2',
        overflowY: 'hidden',
        scrollHeight: 90,
        clientHeight: 44,
      }),
    ],
  })
  assert.equal(hasCellEllipsis(cell as any), true)
})

test('普通自动换行纵向溢出但无 line-clamp 时不判定为省略', () => {
  rangeWidth = 98
  rangeHeight = 90
  const cell = createElement({
    overflowY: 'visible',
    scrollHeight: 90,
    clientHeight: 44,
  })
  assert.equal(hasCellEllipsis(cell as any), false)
})
