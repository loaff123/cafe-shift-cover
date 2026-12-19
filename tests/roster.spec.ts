import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'

const sourceURL = 'https://github.com/loaff123/cafe-shift-cover'
const problems: string[] = []

test.beforeEach(async ({ page, baseURL }) => {
  problems.length = 0
  page.on('pageerror', (error) => problems.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text())
  })
  page.on('requestfailed', (request) => problems.push(`Failed request ${request.url()}`))
  page.on('response', (response) => {
    if (response.status() >= 400) problems.push(`${response.status()} ${response.url()}`)
    if (/^https?:/.test(response.url()) && !response.url().startsWith(baseURL!)) {
      problems.push(`Asset outside project path: ${response.url()}`)
    }
  })
  const response = await page.goto('./')
  expect(response?.ok()).toBe(true)
  await expect(page).toHaveURL(baseURL!)
  await expect(page.getByRole('heading', { name: 'Weekly roster' })).toBeVisible()
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
  expect(
    await page.locator('.brand img').evaluate((img) => (img as HTMLImageElement).naturalWidth),
  ).toBeGreaterThan(0)
  await expect(page.getByRole('link', { name: 'View source on GitHub' })).toHaveAttribute('href', sourceURL)
})

test.afterEach(() => expect(problems).toEqual([]))

async function checkLayout(page: Page, capture?: string) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    page.viewportSize()!.width,
  )
  if (capture && process.env.CAPTURE === '1') {
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.screenshot({ path: `docs/${capture}.png`, animations: 'disabled' })
  }
}

test('sick call, cover, comparison, language, shortage and reset', async ({ page, isMobile }) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const saturday = page.locator('[data-slot="10"]')
  const summary = page.locator('.summary')
  const prompt = page.locator('.prompt')
  const assignments = page.locator('.roster .employee')
  await expect(assignments).toHaveCount(46)
  await expect(page.locator('.roster td:visible')).toHaveCount(isMobile ? 2 : 14)
  await expect(saturday.getByRole('button', { name: 'Mia, Barista' })).toBeVisible()
  await expect(summary).toContainText('184 hours')
  await expect(summary).toContainText('A$5,320')
  await checkLayout(page, isMobile ? undefined : 'desktop')

  await button('Call in sick').click()
  await expect(prompt).toContainText('Leo can cover')
  await expect(prompt).toContainText('3 of 4')
  await expect(summary).toContainText('Pending')
  await expect(assignments).toHaveCount(45)
  await expect(saturday).not.toContainText('Mia')
  await expect(saturday.locator('.seat')).toBeVisible()
  await checkLayout(page)

  await button('Find cover').click()
  await page.mouse.move(1, 1)
  await expect(assignments).toHaveCount(46)
  await expect(page.locator('td.filled')).toHaveCount(1)
  await expect(saturday.locator('.added')).toHaveText('Leo')
  await expect(summary).toContainText('A$5,336')
  await expect(prompt).toContainText('1 shift changed · 2 people affected · +A$16')
  await expect(page.locator('.board')).toBeInViewport({ ratio: 1 })
  await checkLayout(page, isMobile ? 'mobile' : 'covered')

  await button('Original').click()
  await expect(saturday).toContainText('Mia')
  await expect(summary).toContainText('A$5,320')
  await button('中文').click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-Hans')
  await expect(button('原始排班')).toHaveAttribute('aria-pressed', 'true')
  await button('替班后').click()
  await expect(prompt).toContainText('涉及 2 人')
  await expect(saturday.locator('.added')).toHaveText('Leo')
  await checkLayout(page)
  if (isMobile) {
    await button('周一 13').click()
    await button('原始排班').click()
    await expect(page.locator('[data-slot="0"]')).toBeVisible()
    await expect(saturday).toBeHidden()
    await button('替班后').click()
    await expect(page.locator('[data-slot="0"]')).toBeVisible()
  }
  await button('EN').click()
  await page.getByRole('combobox').selectOption('noCover')
  await expect(prompt).toContainText('short 1 barista')
  await expect(prompt).toContainText('All 5 baristas are unavailable')
  await expect(saturday.locator('.seat')).toBeVisible()
  await expect(summary).toContainText('Pending')
  await checkLayout(page)
  await button('Reset').click()
  await expect(page.getByRole('combobox')).toHaveValue('available')
  await expect(button('Call in sick')).toBeVisible()
  await expect(page.locator('.badge')).toHaveText('Fully staffed')
  await expect(saturday).toContainText('Mia')
  await expect(assignments).toHaveCount(46)
})

test('keyboard controls, staff details and all three downloads', async ({ page }) => {
  await page.getByRole('button', { name: 'Pause motion' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'off')
  await page.getByRole('button', { name: 'Play motion' }).press('Space')
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'on')
  await page.locator('[data-slot="10"]').getByRole('button', { name: 'Mia, Barista' }).press('Enter')
  await expect(page.getByRole('dialog')).toContainText('A$30/hr')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)

  await expect(page.getByText('Cached scenarios', { exact: true })).toBeVisible()
  await page.locator('.details summary').press('Enter')
  await expect(page.getByText('No cover · INFEASIBLE', { exact: true })).toBeVisible()
  await expect(page.getByText('Updated · OPTIMAL', { exact: true })).toBeVisible()
  await expect(page.locator('.details-body')).toContainText('(A$34 − A$30) × 4 = A$16')
  await checkLayout(page)

  const menu = page.locator('button[aria-controls="exports"]')
  await menu.press('Enter')
  await page.keyboard.press('Escape')
  await expect(menu).toBeFocused()
  for (const [label, kind] of [
    ['Original roster', 'original'],
    ['Updated roster', 'updated'],
    ['Change log', 'changes'],
  ]) {
    await menu.click()
    const pending = page.waitForEvent('download')
    await page.getByRole('button', { name: label, exact: true }).click()
    const download = await pending
    expect(download.suggestedFilename()).toBe(`cafe-shifts-${kind}.csv`)
    const rows = (await readFile(await download.path(), 'utf8')).trimEnd().split('\r\n').slice(1)
    expect(rows).toHaveLength(kind === 'changes' ? 2 : 46)
    const wages = rows.reduce((sum, row) => sum + Number(row.split(',').at(-2)), 0)
    expect(wages).toBe(kind === 'changes' ? 1600 : kind === 'original' ? 532000 : 533600)
  }
})

test('public source and README link back to the live demo', async ({ page, baseURL, isMobile }) => {
  test.skip(!process.env.DEMO_URL, 'Requires a public GitHub Pages deployment')
  const opening = page.waitForEvent('popup')
  await page.getByRole('link', { name: 'View source on GitHub' }).click()
  const repo = await opening
  await expect(repo).toHaveURL(sourceURL)
  // GitHub replaces the initial README during hydration. Let the rendered
  // article and its image settle before targeting the small mobile link.
  await repo.waitForLoadState('load')
  const screenshot = repo.locator('article img[alt^="Weekly roster"]').first()
  const back = repo.locator(`article a[href="${baseURL}"]`).first()
  await expect(async () => {
    await screenshot.scrollIntoViewIfNeeded({ timeout: 3000 })
    await expect(screenshot).toBeVisible()
    expect(await screenshot.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
    await back.scrollIntoViewIfNeeded({ timeout: 3000 })
    await expect(back).toBeInViewport({ ratio: 1 })
  }).toPass({ timeout: 20_000 })
  const demo = Promise.race([repo.waitForEvent('popup'), repo.waitForURL(baseURL!).then(() => repo)])
  if (isMobile) await back.tap()
  else await back.click()
  await expect((await demo).getByRole('button', { name: 'Call in sick' })).toBeVisible()
})
