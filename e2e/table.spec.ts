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

  test('全屏时锁定文档滚动，退出后恢复', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 400 })
    await page.goto('/components/table/global-config')
    await expect(page.locator('.pro-table-wrapper').first()).toBeVisible()
    await page.evaluate(() => {
      const tail = document.createElement('div')
      tail.style.height = '1200px'
      document.body.appendChild(tail)
    })
    // 该示例嵌套 ConfigProvider 使用 pro- 前缀，而 play 全局样式编译为 pro1-；
    // 注入与 table.less 一致的全屏样式以模拟前缀一致的实际环境
    await page.addStyleTag({
      content: `.pro-table-maximize {
        position: fixed; top: 0; right: 0; left: 0; z-index: 300;
        box-sizing: border-box; height: 100vh; padding: 10px 10px 0;
        background: hsl(var(--pro-background));
      }`,
    })

    await page.locator('.anticon-fullscreen').first().click()
    await expect(page.locator('.pro-table-maximize')).toBeVisible()
    await page.waitForFunction(
      () => getComputedStyle(document.documentElement).overflowY === 'hidden',
    )

    await page.mouse.move(640, 200)
    await page.mouse.wheel(0, 400)
    await page.waitForTimeout(200)
    expect(await page.evaluate(() => window.scrollY)).toBe(0)
    expect(
      await page.evaluate(() =>
        Math.round(document.querySelector('.pro-table-maximize')!.getBoundingClientRect().height),
      ),
    ).toBe(400)

    await page.locator('.anticon-fullscreen-exit').first().click()
    await expect(page.locator('.pro-table-maximize')).toHaveCount(0)
    await page.waitForFunction(() => document.documentElement.style.overflow === '')
    expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeGreaterThan(400)
  })

  test('全屏时查询表单展开收起后表格填满剩余视口', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 500 })
    await page.goto('/components/table/global-config')
    await expect(page.locator('.pro-table-wrapper').first()).toBeVisible()
    await page.addStyleTag({
      content: `.pro-table-maximize {
        position: fixed; top: 0; right: 0; left: 0; z-index: 300;
        box-sizing: border-box; height: 100vh; padding: 10px 10px 0;
        background: hsl(var(--pro-background));
      }`,
    })

    await page.locator('.anticon-fullscreen').first().click()
    await expect(page.locator('.pro-table-maximize')).toBeVisible()
    await page.waitForTimeout(200)

    const measure = () =>
      page.evaluate(() => {
        const root = document.querySelector('.pro-table-maximize .pro-table') as HTMLElement | null
        const container = root?.parentElement
        if (!root || !container) return null
        const rootRect = root.getBoundingClientRect()
        const containerRect = container.getBoundingClientRect()
        return {
          viewportHeight: window.innerHeight,
          rootTop: Math.round(rootRect.top),
          rootHeight: Math.round(rootRect.height),
          belowRootHeight: Math.round(containerRect.bottom - rootRect.bottom),
          gap: Math.round(window.innerHeight - containerRect.bottom),
        }
      })

    expect(await measure()).toMatchObject({ gap: 0 })

    const collapseButton = page.locator('.pro-query-filter-collapse-button').first()
    await expect(collapseButton).toBeVisible()
    await collapseButton.click()
    await page.waitForTimeout(200)
    expect(await measure()).toMatchObject({ gap: 0 })

    await collapseButton.click()
    await page.waitForTimeout(200)
    expect(await measure()).toMatchObject({ gap: 0 })
  })

  test('工具栏导出按钮可下载 CSV', async ({ page }) => {
    await page.goto('/components/table/export-basic')
    const exportBtn = page.locator('[class*="toolbar-actions-item"] .anticon-download').first()
    await expect(exportBtn).toBeVisible()
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      exportBtn.click(),
    ])
    expect(download.suggestedFilename()).toMatch(/\.csv$/)
  })
})
