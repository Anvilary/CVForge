import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { PDFDocument } from 'pdf-lib'
import { CV_STATE_KEY } from './support/cvStorage'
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
