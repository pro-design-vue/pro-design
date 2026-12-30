import { expect, test } from '@playwright/test'

test('requiredMark="optional" 标记不换行且不影响 label 高度', async ({ page }) => {
  await page.goto('/components/form/validation')
  await expect(page.locator('[class*="form-item-optional"]').first()).toBeVisible()

  const labels = page.locator('[class*="ant-form-item-label"]')
  const heights = await labels.evaluateAll((els) =>
    els.map((el) => el.querySelector('label')?.getBoundingClientRect().height ?? 0),
  )
  expect(new Set(heights).size).toBe(1, '有无 optional 标记的 label 高度应一致')

  const optional = page.locator('[class*="form-item-optional"]').first()
  const [whiteSpace, optHeight] = await optional.evaluate((el) => [
    getComputedStyle(el).whiteSpace,
    el.getBoundingClientRect().height,
  ])
  expect(whiteSpace).toBe('nowrap')
  expect(optHeight).toBeLessThanOrEqual(heights[0]!, 'optional 标记不应换行撑高 label')
})
