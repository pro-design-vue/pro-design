import { expect, test } from '@playwright/test'

test('只读模式复制图标紧贴文本末尾而非容器右端', async ({ page }) => {
  await page.goto('/components/form/readonly')
  const readonly = page.locator('div[class*="form-readonly-custom-ui"]').first()
  const text = readonly.locator('[class*="form-readonly-text"]').first()
  const icon = readonly.locator('[class*="form-readonly-copy-icon"]').first()
  await expect(text).toBeVisible()
  await expect(icon).toBeVisible()

  const readonlyBox = await readonly.boundingBox()
  const textBox = await text.boundingBox()
  const iconBox = await icon.boundingBox()
  expect(readonlyBox).not.toBeNull()
  expect(textBox).not.toBeNull()
  expect(iconBox).not.toBeNull()

  const gap = iconBox!.x - (textBox!.x + textBox!.width)
  const trailingSpace = readonlyBox!.x + readonlyBox!.width - (iconBox!.x + iconBox!.width)
  expect(gap).toBeGreaterThanOrEqual(0)
  expect(gap).toBeLessThan(8)
  expect(trailingSpace).toBeGreaterThan(8)
})

test('只读复制 tooltip 锚定在文本与图标内容上方而非整行中央', async ({ page }) => {
  await page.goto('/components/form/readonly')
  const readonly = page.locator('div[class*="form-readonly-custom-ui"]').first()
  const content = readonly.locator('[class*="form-readonly-content"]').first()
  await expect(content).toBeVisible()

  const readonlyBox = await readonly.boundingBox()
  const contentBox = await content.boundingBox()
  expect(readonlyBox).not.toBeNull()
  expect(contentBox).not.toBeNull()
  expect(contentBox!.width).toBeLessThan(readonlyBox!.width - 20, '内容锚点应窄于整行容器')

  await content.hover()
  const tooltip = page.locator('[class*="ant-tooltip-placement-"]:visible').first()
  await expect(tooltip).toBeVisible()
  const tooltipBox = await tooltip.boundingBox()
  expect(tooltipBox).not.toBeNull()

  const tooltipCenter = tooltipBox!.x + tooltipBox!.width / 2
  const contentCenter = contentBox!.x + contentBox!.width / 2
  expect(Math.abs(tooltipCenter - contentCenter)).toBeLessThan(24, 'tooltip 应位于内容上方')
  expect(tooltipBox!.y).toBeLessThan(contentBox!.y, 'tooltip 应在内容上方展示')
  expect(tooltipBox!.y + tooltipBox!.height).toBeLessThanOrEqual(
    contentBox!.y + 20,
    'tooltip 不应落到内容下方',
  )
})

test('只读模式 label 比展示值更浅，突出值内容', async ({ page }) => {
  await page.goto('/components/form/readonly')
  const item = page.locator('[class*="form-item-readonly"]').first()
  await expect(item).toBeVisible()
  const label = item.locator('[class*="ant-form-item-label"] label').first()
  const value = item.locator('[class*="form-readonly-text"]').first()
  await expect(label).toBeVisible()
  await expect(value).toBeVisible()

  const [labelColor, valueColor] = await Promise.all([
    label.evaluate((el) => getComputedStyle(el).color),
    value.evaluate((el) => getComputedStyle(el).color),
  ])
  const brightness = (color: string) => {
    const [r, g, b] = color.match(/\d+/g)!.map(Number)
    return (r + g + b) / 3
  }
  expect(labelColor).not.toEqual(valueColor)
  expect(brightness(labelColor)).toBeGreaterThan(
    brightness(valueColor),
    '浅色主题下 label 应比值浅',
  )
})

test('只读模式空值不显示复制图标', async ({ page }) => {
  await page.goto('/components/form/readonly')
  const empty = page
    .locator('div[class*="form-readonly-custom-ui"]')
    .filter({ hasText: '未填写' })
    .first()
  await expect(empty).toBeVisible()
  expect(await empty.locator('[class*="form-readonly-copy-icon"]').count()).toBe(0)
})
