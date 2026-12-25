import { expect, test } from '@playwright/test'

test.describe('ProModal / ProDrawer v-model 真实交互', () => {
  test('ProModal 关闭按钮触发 defineModel update:open 并隐藏弹窗', async ({ page }) => {
    await page.goto('/components/modal/basic')
    await page.getByRole('button', { name: '打开对话框' }).click()

    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await dialog.locator('[class*="close"]').first().click()
    await expect(dialog).toBeHidden()
  })
})
