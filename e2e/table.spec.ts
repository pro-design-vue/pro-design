import { expect, test } from '@playwright/test'

test.describe('ProTable 真实浏览器回归', () => {
  test('列设置弹窗可打开、切换列显隐并关闭', async ({ page }) => {
    await page.goto('/components/table/global-config')
    await expect(page.getByRole('cell', { name: '姓名' }).first()).toBeVisible()

    const settingBtn = page.locator('.anticon-setting').first()
    await expect(settingBtn).toBeVisible()
    await settingBtn.click()

    const popover = page.locator('.ant-popover, [class*="column-setting"]').first()
    await expect(popover).toBeVisible()
    const checkbox = popover.locator('input[type="checkbox"]').first()
    const checkedBefore = await checkbox.isChecked()
    await checkbox.click({ force: true })
    await expect(checkbox).not.toHaveProperty('checked', checkedBefore)
    await page.keyboard.press('Escape')
  })

  test('列宽拖拽手柄真实改变列宽并触发 resize-column', async ({ page }) => {
    await page.goto('/components/table/column-resizable')
    await expect(page.getByText('拖动表头右侧的分隔线试试')).toBeVisible()

    const handle = page.locator('[class*="resize-handle"], [class*="resizable-handle"]').first()
    await expect(handle).toBeVisible()
    const box = await handle.boundingBox()
    expect(box).not.toBeNull()
    await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2)
    await page.mouse.down()
    await page.mouse.move(box!.x + box!.width / 2 + 40, box!.y + box!.height / 2, { steps: 6 })
    await page.mouse.up()

    await expect(page.getByText(/宽度调整为 \d+px/)).toBeVisible()
  })

  test('固定表头在真实滚动中保持可见', async ({ page }) => {
    await page.goto('/components/table/fixed')
    const header = page.locator('thead, [class*="table-header"]').first()
    await expect(header).toBeVisible()
    const before = await header.boundingBox()
    expect(before).not.toBeNull()

    await page.mouse.wheel(0, 600)
    await page.waitForTimeout(200)
    const after = await header.boundingBox()
    expect(after).not.toBeNull()
    expect(Math.abs(after!.y - before!.y)).toBeLessThan(60)
  })

  test('悬浮滚动条下右侧固定列对齐，不受系统滚动条宽度影响', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'platform', { get: () => 'Win32' })
    })
    await page.goto('/components/table/virtual-large')
    await expect(page.locator('.pro1-table-body-viewport-container').first()).toBeVisible()
    await page.waitForTimeout(300)

    const measure = () =>
      page.evaluate(() => {
        const q = (s: string) => document.querySelector(s) as HTMLElement | null
        return {
          headerRight: q('.pro1-table-header .pro1-table-fix-right')?.getBoundingClientRect().right,
          bodyRight: q('.pro1-table-body .pro1-table-fix-right')?.getBoundingClientRect().right,
          bodyVpRight: q('.pro1-table-body-viewport-container')?.getBoundingClientRect().right,
          headerVpRight: q('.pro1-table-center-viewport')?.getBoundingClientRect().right,
          bodyVpWidthStyle: q('.pro1-table-body-viewport-container')?.style.width,
        }
      })

    for (const scrolled of [false, true]) {
      if (scrolled) {
        await page.evaluate(() => {
          const b = document.querySelector('.pro1-table-body-container') as HTMLElement
          b.scrollLeft = 99999
        })
        await page.waitForTimeout(200)
      }
      const m = await measure()
      expect(Math.abs(m.headerRight! - m.bodyRight!)).toBeLessThanOrEqual(1)
      expect(Math.abs(m.bodyRight! - m.bodyVpRight!)).toBeLessThanOrEqual(1)
      expect(Math.abs(m.headerRight! - m.headerVpRight!)).toBeLessThanOrEqual(1)
      expect(m.bodyVpWidthStyle).toBe('calc(100% + 0px)')
    }
  })
})
