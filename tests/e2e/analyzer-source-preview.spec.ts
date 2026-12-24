import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { PDFDocument, StandardFonts } from 'pdf-lib'

async function createSamplePdf(pageCount: number) {
  const pdf = await PDFDocument.create()
  const font = await pdf.embedFont(StandardFonts.Helvetica)

  for (let index = 0; index < pageCount; index += 1) {
    const page = pdf.addPage([595, 842])
    page.drawText(`Candidate Sample - Page ${index + 1}`, { x: 50, y: 780, size: 18, font })
    page.drawText('alex.sample@example.org | +351 910 000 000 | Lisbon', { x: 50, y: 752, size: 11, font })
    if (index === 0) {
      page.drawText('EXPERIENCE', { x: 50, y: 716, size: 13, font })
      page.drawText('Senior Engineer | Example Corp | 2021 - Present', { x: 50, y: 692, size: 11, font })
      page.drawText('Reduced latency by 35% across 200,000 daily requests.', { x: 50, y: 670, size: 11, font })
    } else {
      page.drawText('EDUCATION', { x: 50, y: 716, size: 13, font })
      page.drawText('BSc Computer Science | Example University | 2016 - 2020', { x: 50, y: 692, size: 11, font })
      page.drawText('SKILLS', { x: 50, y: 656, size: 13, font })
      page.drawText('TypeScript, Go, PostgreSQL, Docker', { x: 50, y: 632, size: 11, font })
    }
  }

  return Buffer.from(await pdf.save())
}

test('Analyzer Source Viewer renders uploaded PDF pages on canvas with zoom and Fit controls', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/analyzer')
  const fileInput = page.locator('input[type="file"]')

  await fileInput.setInputFiles({
    name: 'two-page-sample.pdf',
    mimeType: 'application/pdf',
    buffer: await createSamplePdf(2),
  })

  const pages = page.locator('[data-source-preview-page] canvas')
  await expect(pages).toHaveCount(2, { timeout: 20_000 })

  // Verify the rendered canvas actually contains drawn pixels (not a blank box).
  await expect.poll(async () => pages.first().evaluate((canvas) => {
    const el = canvas as HTMLCanvasElement
    if (el.width === 0 || el.height === 0) return 0
    const ctx = el.getContext('2d', { willReadFrequently: true })
    if (!ctx) return 0
    const data = ctx.getImageData(0, 0, Math.min(el.width, 200), Math.min(el.height, 200)).data
    let nonWhite = 0
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] > 0 && (data[i] < 245 || data[i + 1] < 245 || data[i + 2] < 245)) {
        nonWhite += 1
      }
    }
    return nonWhite
  }), { timeout: 20_000 }).toBeGreaterThan(20)

  const toolbar = page.getByRole('toolbar', { name: 'Source PDF preview controls' })
  await expect(toolbar).toBeVisible()
  await expect(toolbar.getByTestId('preview-page-count')).toHaveText('2 pages')

  const initialWidth = await pages.first().evaluate((el) => el.getBoundingClientRect().width)
  await toolbar.getByRole('button', { name: 'Zoom in PDF preview' }).click()
  await expect.poll(() => pages.first().evaluate((el) => el.getBoundingClientRect().width)).toBeGreaterThan(initialWidth * 1.1)
  await toolbar.getByRole('button', { name: 'Zoom out PDF preview' }).click()
  await toolbar.getByRole('button', { name: 'Zoom out PDF preview' }).click()
  await expect.poll(() => pages.first().evaluate((el) => el.getBoundingClientRect().width)).toBeLessThan(initialWidth)
  await toolbar.getByRole('button', { name: 'Fit PDF preview to panel' }).click()
  await expect.poll(() => pages.first().evaluate((el) => el.getBoundingClientRect().width)).toBeCloseTo(initialWidth, 0)

  const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  const serious = axe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
  expect(serious).toEqual([])

  await page.getByRole('button', { name: 'Clear PDF' }).click()
  await expect(page.getByRole('heading', { name: 'Source Viewer' })).toBeVisible()
  await expect(pages).toHaveCount(0)
})

test('Builder preview dock shows page count and Analyze handoff prioritizes score ahead of extraction', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/builder')
  await page.getByLabel('Full Name').fill('Clara Mendes')
  await page.getByLabel('Professional Summary').fill('Engineer focused on reliable services.')

  const dock = page.getByRole('toolbar', { name: 'PDF preview controls' })
  await expect(dock.getByTestId('preview-page-count')).toHaveText('1 page', { timeout: 20_000 })

  await dock.getByRole('link', { name: 'Analyze', exact: true }).click()
  await expect(page).toHaveURL(/\/analyzer\?source=builder$/)

  const scoreCard = page.locator('.workbench-section-card', { hasText: 'ATS-Style CV Analysis' })
  const extractionCard = page.locator('.workbench-section-card', { hasText: 'Extraction Analysis' })
  await expect(scoreCard).toBeVisible()
  await expect(extractionCard).toBeVisible()

  const scoreTop = (await scoreCard.boundingBox())!.y
  const extractionTop = (await extractionCard.boundingBox())!.y
  expect(scoreTop).toBeLessThan(extractionTop)
  await expect(extractionCard.getByText('Upload a PDF to see results.')).toBeHidden()
  await expect(page.getByRole('link', { name: 'Back to Builder' })).toHaveAttribute('href', '/builder')
})

