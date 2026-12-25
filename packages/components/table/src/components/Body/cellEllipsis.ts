/**
 * 判断单元格内容是否被省略，用于决定是否显示单元格提示
 * @param firstChild 单元格内容节点
 */
export function hasCellEllipsis(firstChild: HTMLElement): boolean {
  const range = document.createRange()
  range.setStart(firstChild, 0)
  range.setEnd(firstChild, firstChild.childNodes.length)
  const rect = range.getBoundingClientRect()
  let rangeWidth = rect.width
  rangeWidth - Math.floor(rangeWidth) < 1e-3 && (rangeWidth = Math.floor(rangeWidth))
  const styles = window.getComputedStyle(firstChild, null)
  const pLeft = Number.parseInt(styles.paddingLeft, 10) || 0
  const pRight = Number.parseInt(styles.paddingRight, 10) || 0
  const pTop = Number.parseInt(styles.paddingTop, 10) || 0
  const pBottom = Number.parseInt(styles.paddingBottom, 10) || 0
  if (
    rangeWidth + (pLeft + pRight) > firstChild.offsetWidth ||
    firstChild.scrollWidth > firstChild.offsetWidth
  ) {
    return true
  }
  // 多行省略（-webkit-line-clamp）表现为纵向裁切，需结合 range 高度与 scrollHeight 判断
  if (isLineClamped(styles)) {
    const rangeHeight = rect.height ?? 0
    if (
      rangeHeight + (pTop + pBottom) > firstChild.offsetHeight + 1 ||
      firstChild.scrollHeight > firstChild.clientHeight + 1
    ) {
      return true
    }
  }
  // 文本在子容器内被省略时（如图标复制时文本单独作为省略容器），上面的宽度比较体现不出被图标挤出的部分，
  // 继续检查内容被裁切的文本省略容器；被裁切的非文本内容（如图片）不算省略
  return Array.from(firstChild.querySelectorAll<HTMLElement>('*')).some((child) => {
    const childStyles = window.getComputedStyle(child, null)
    if (isLineClamped(childStyles)) {
      return child.scrollHeight > child.clientHeight + 1
    }
    if (child.scrollWidth <= child.clientWidth + 1) {
      return false
    }
    const { overflowX, textOverflow } = childStyles
    return (overflowX === 'hidden' || overflowX === 'clip') && textOverflow === 'ellipsis'
  })
}

function isLineClamped(styles: CSSStyleDeclaration): boolean {
  const raw =
    (styles as any).webkitLineClamp ??
    (styles as any)['-webkit-line-clamp'] ??
    (styles as any).lineClamp
  const line = Number.parseInt(raw, 10)
  if (!(line > 0)) {
    return false
  }
  const overflow = styles.overflowY || styles.overflow
  return overflow === 'hidden' || overflow === 'clip'
}
