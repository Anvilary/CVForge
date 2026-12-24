import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { PDFDocument } from 'pdf-lib'
import { CV_STATE_KEY } from './support/cvStorage'
import { extractPdf } from './support/pdfText'
import { cvPayload, openBuilderWithCV, waitForFirstPreview } from './support/previewFixtures'

async function expandSettings(page: Page) {
  const heading = page.getByRole('heading', { name: 'Builder Settings' })
  await heading.scrollIntoViewIfNeeded()
  const card = heading.locator('xpath=ancestor::*[.//button[@aria-label="Expand section"]][1]')
  if (await card.getByRole('button', { name: 'Expand section' }).isVisible().catch(() => false)) {
    await card.getByRole('button', { name: 'Expand section' }).click()
  }
}

test('NumberInput preserves partial editing, clamps out-of-range values, and supports keyboard stepping', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await openBuilderWithCV(page, cvPayload())
  await waitForFirstPreview(page)
  await expandSettings(page)

  // Clearing Base Size should leave it blank instead of snapping to "0", and typing 9 yields "9".
  const baseSize = page.getByLabel(/Base Size/i)
  await baseSize.click()
  await baseSize.press('Control+a')
  await baseSize.press('Backspace')
  await expect(baseSize).toHaveValue('')
  await baseSize.pressSequentially('9')
  await expect(baseSize).toHaveValue('9')
  await baseSize.blur()

  // Keyboard ArrowUp/ArrowDown on Line Spacing and Section Spacing updates state and persists.
  const lineSpacing = page.getByLabel(/Line Spacing/i)
  await lineSpacing.focus()
  await expect(lineSpacing).toHaveValue('0.5')
  await lineSpacing.press('ArrowUp')
  await expect(lineSpacing).toHaveValue('0.55')
  await lineSpacing.press('ArrowDown')
  await lineSpacing.press('ArrowDown')
  await expect(lineSpacing).toHaveValue('0.45')

  const sectionSpacing = page.getByLabel('Section Spacing')
  await sectionSpacing.focus()
  await expect(sectionSpacing).toHaveValue('20')
  await sectionSpacing.press('ArrowUp')
  await expect(sectionSpacing).toHaveValue('21')

  // Open Advanced PDF Layout and type an out-of-range Top bar height.
  await page.getByText('Advanced PDF Layout').click()
  const topBar = page.getByLabel(/Top bar/i)
  await topBar.fill('200')
  await topBar.blur()
  await expect(topBar).toHaveValue('16')

  const workGap = page.getByLabel(/^Work\b/i)
  await workGap.fill('-50')
  await workGap.blur()
  await expect(workGap).toHaveValue('0')

  // Verify persisted localStorage values are clamped.
  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) || '{}'), CV_STATE_KEY)
  expect(saved.settings.fontSize).toBe(9)
  expect(saved.settings.sectionSpacing).toBe(21)
  expect(saved.settings.topBarHeight).toBe(16)
  expect(saved.settings.workEntryGap).toBe(0)

  // Reload and confirm controls and exported PDF reflect clamped persisted values.
  await page.reload()
  await waitForFirstPreview(page)
  await expandSettings(page)
  await expect(page.getByLabel(/Base Size/i)).toHaveValue('9')
  await expect(page.getByLabel(/Line Spacing/i)).toHaveValue('0.45')
  await expect(page.getByLabel('Section Spacing')).toHaveValue('21')
  await page.getByText('Advanced PDF Layout').click()
  await expect(page.getByLabel(/Top bar/i)).toHaveValue('16')
  await expect(page.getByLabel(/^Work\b/i)).toHaveValue('0')

  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download' }).click()
  const download = await downloadPromise
  const pdfBuffer = await readFile((await download.path())!)
  const pdf = await PDFDocument.load(pdfBuffer)
  expect(pdf.getPageCount()).toBeGreaterThanOrEqual(1)
})

test('sliders support keyboard navigation, sync with inputs, persist, and match exported PDF margins', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await openBuilderWithCV(page, cvPayload())
  await waitForFirstPreview(page)
  await expandSettings(page)

  const sideMarginSlider = page.getByRole('slider', { name: 'Adjust left and right page margins' })
  const sideMarginInput = page.getByRole('spinbutton', { name: 'Side Margins' })
  await expect(sideMarginInput).toHaveValue('50')

  await sideMarginSlider.focus()
  await sideMarginSlider.press('Home')
  await expect(sideMarginInput).toHaveValue('24')
  await sideMarginSlider.press('End')
  await expect(sideMarginInput).toHaveValue('72')
  await sideMarginSlider.press('ArrowLeft')
  await expect(sideMarginInput).toHaveValue('71')
  await sideMarginSlider.press('ArrowRight')
  await expect(sideMarginInput).toHaveValue('72')

  const bulletSlider = page.getByRole('slider', { name: 'Adjust gap between bullet items' })
  await bulletSlider.focus()
  await bulletSlider.press('End')
  await expect(page.getByRole('spinbutton', { name: 'Bullet Gap' })).toHaveValue('8')

  await page.reload()
  await waitForFirstPreview(page)
  await expandSettings(page)
  await expect(page.getByRole('spinbutton', { name: 'Side Margins' })).toHaveValue('72')
  await expect(page.getByRole('spinbutton', { name: 'Bullet Gap' })).toHaveValue('8')

  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download' }).click()
  const pdfBuffer = await readFile((await (await downloadPromise).path())!)
  const extracted = await extractPdf(pdfBuffer)
  expect(extracted.lines.join(' ').length).toBeGreaterThan(50)
  expect(extracted.minLeft).toBeGreaterThanOrEqual(71)
  expect(extracted.maxRight).toBeLessThanOrEqual(extracted.pageWidth - 71)
})

test('layout presets, header alignment, and section heading styles persist and keep PDF text intact', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await openBuilderWithCV(page, cvPayload())
  await waitForFirstPreview(page)
  await expandSettings(page)

  const compact = page.getByRole('button', { name: /Compact/i })
  const balanced = page.getByRole('button', { name: /Balanced/i })
  const spacious = page.getByRole('button', { name: /Spacious/i })

  await expect(balanced).toHaveAttribute('aria-pressed', 'true')
  await compact.click()
  await expect(compact).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('spinbutton', { name: 'Side Margins' })).toHaveValue('36')

  await spacious.click()
  await expect(spacious).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('spinbutton', { name: 'Side Margins' })).toHaveValue('58')

  await page.getByRole('group', { name: 'Header layout' }).getByRole('button', { name: 'Centered' }).click()
  await page.getByRole('group', { name: 'Section heading style' }).getByRole('button', { name: 'Underline' }).click()

  await page.reload()
  await waitForFirstPreview(page)
  await expandSettings(page)
  await expect(page.getByRole('button', { name: /Spacious/i })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('group', { name: 'Header layout' }).getByRole('button', { name: 'Centered' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('group', { name: 'Section heading style' }).getByRole('button', { name: 'Underline' })).toHaveAttribute('aria-pressed', 'true')

  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download' }).click()
  const pdfBuffer = await readFile((await (await downloadPromise).path())!)
  const extracted = await extractPdf(pdfBuffer)
  const fullText = extracted.lines.join(' ')
  expect(fullText).toContain('WORK EXPERIENCE')
  expect(fullText).toContain('SKILLS')

  // Axe check on desktop and mobile with expanded Settings and sliders visible.
  const desktopAxe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  expect(desktopAxe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([])

  await page.setViewportSize({ width: 390, height: 844 })
  const mobileAxe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  expect(mobileAxe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([])
})

test('Load ATS-ready example starts a 1-page CV that survives reload and scores >= 95', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/builder')
  await page.getByRole('button', { name: 'Load ATS-ready example' }).click()

  const dock = page.getByRole('toolbar', { name: 'PDF preview controls' })
  await expect(dock.getByTestId('preview-page-count')).toHaveText('1 page', { timeout: 20_000 })
  await expect(page.getByLabel('Full Name')).toHaveValue('Clara Mendes')

  await page.reload()
  await expect(page.getByLabel('Full Name')).toHaveValue('Clara Mendes')
  await expect(dock.getByTestId('preview-page-count')).toHaveText('1 page', { timeout: 20_000 })

  await dock.getByRole('link', { name: 'Analyze', exact: true }).click()
  await expect(page).toHaveURL(/\/analyzer\?source=builder$/)
  const scoreText = await page.locator('.workbench-section-card', { hasText: 'ATS-Style CV Analysis' }).locator('strong.text-2xl').textContent()
  expect(Number(scoreText)).toBeGreaterThanOrEqual(95)
})
