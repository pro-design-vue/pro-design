/*
 * @Author: shen
 * @Date: 2025-05-26 11:27:18
 * @LastEditors: shen
 * @LastEditTime: 2025-10-16 19:24:56
 * @Description:
 */
/**
 * 更新 CSS 变量的函数
 * @param variables 要更新的 CSS 变量与其新值的映射（传入当前完整集合，未包含的旧变量会被移除）
 * @param className 作用的选择器
 * @param id 样式表元素 id
 */
function updateCSSVariables(
  variables: { [key: string]: string },
  className = ':root',
  id = '__pro-styles__',
): void {
  if (!variables) {
    return
  }

  // 获取或创建内联样式表元素（同步挂载，避免与主题 class 切换之间出现闪烁）
  let styleElement = document.getElementById(id) as HTMLStyleElement | null
  if (!styleElement) {
    styleElement = document.createElement('style')
    styleElement.id = id
    document.head.append(styleElement)
  }

  const sheet = styleElement.sheet
  // 优先走 CSSOM 增量更新：仅对变化的变量 setProperty，
  // 避免整段 textContent 替换导致样式表全量重解析与不必要的样式失效。
  if (sheet) {
    if (sheet.cssRules.length === 0) {
      sheet.insertRule(`${className} {}`, 0)
    }
    const rule = sheet.cssRules[0] as CSSStyleRule

    for (const [key, value] of Object.entries(variables)) {
      if (rule.style.getPropertyValue(key) !== value) {
        rule.style.setProperty(key, value)
      }
    }

    // 移除本次不再包含的变量（例如颜色重置回默认色），让内置默认样式生效
    for (const key of Array.from(rule.style)) {
      if (!Object.prototype.hasOwnProperty.call(variables, key)) {
        rule.style.removeProperty(key)
      }
    }
    return
  }

  // 兜底：极少数环境下 sheet 尚不可用时，回退为整段写入
  let cssText = className + ' {'
  for (const key in variables) {
    if (Object.prototype.hasOwnProperty.call(variables, key)) {
      cssText += `${key}: ${variables[key]};`
    }
  }
  cssText += '}'
  styleElement.textContent = cssText
}

export { updateCSSVariables }
