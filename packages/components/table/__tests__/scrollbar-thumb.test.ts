/**
 * 悬浮自定义滚动条 thumb 几何与拖拽换算：
 * 跨平台统一，thumb 尺寸/位置由容器的 scrollSize/clientSize/scroll 决定。
 */
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { getThumbGeometry, getThumbScrollFromDrag } from '../src/utils/scrollbarThumb'

describe('悬浮滚动条 thumb 几何', () => {
  it('内容不溢出时 thumb 尺寸为 0', () => {
    const g = getThumbGeometry(300, 300, 0)
    assert.equal(g.size, 0)
    assert.equal(g.offset, 0)
    assert.equal(getThumbGeometry(0, 300, 0).size, 0)
  })

  it('按可视比例计算 thumb 尺寸，并保证最小可拖拽长度', () => {
    const g = getThumbGeometry(3000, 300, 0, 24)
    assert.equal(g.size, 30)
    const tiny = getThumbGeometry(100000, 300, 0, 24)
    assert.equal(tiny.size, 24)
  })

  it('位置随滚动线性映射且始终落在轨道内', () => {
    const scrollSize = 3000
    const clientSize = 300
    const g0 = getThumbGeometry(scrollSize, clientSize, 0, 24)
    const gMid = getThumbGeometry(scrollSize, clientSize, 1350, 24)
    const gEnd = getThumbGeometry(scrollSize, clientSize, scrollSize - clientSize, 24)
    assert.equal(g0.offset, 0)
    assert.equal(gMid.offset, (clientSize - gMid.size) / 2)
    assert.equal(gEnd.offset, clientSize - gEnd.size)
    assert.equal(Math.round(gMid.offset + gMid.size / 2), clientSize / 2)
  })

  it('拖拽 delta 线性换算为 scroll，并钳制在 [0, maxScroll]', () => {
    const scrollSize = 3000
    const clientSize = 300
    const thumb = getThumbGeometry(scrollSize, clientSize, 0, 24).size
    assert.equal(
      getThumbScrollFromDrag(clientSize - thumb, scrollSize, clientSize, thumb, 0),
      scrollSize - clientSize,
    )
    assert.equal(getThumbScrollFromDrag(-99999, scrollSize, clientSize, thumb, 0), 0)
    assert.equal(
      getThumbScrollFromDrag(99999, scrollSize, clientSize, thumb, 0),
      scrollSize - clientSize,
    )
    assert.equal(
      getThumbScrollFromDrag((clientSize - thumb) / 2, scrollSize, clientSize, thumb, 0),
      (scrollSize - clientSize) / 2,
    )
  })
})
