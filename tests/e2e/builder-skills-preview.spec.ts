import { expect, test, type Locator, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { CV_STATE_KEY, readStorage, seedStorage } from './support/cvStorage'
import { downloadBuilderPdf, extractPdf } from './support/pdfText'
import {
  cvPayload,
  documentSignature,
  firstPageSignature,
  openBuilderWithCV,
  showEditPanel,
  showPreviewPanel,
  waitForFirstPreview,
} from './support/previewFixtures'

function sectionCard(page: Page, title: string) {
  return page.locator('.workbench-section-card').filter({ has: page.locator('h2', { hasText: title }) }).first()
}

async function expandSection(page: Page, title: string) {
  const card = sectionCard(page, title)
  const expandBtn = card.getByRole('button', { name: 'Expand section' })
  if ((await expandBtn.count()) > 0) {
    await expandBtn.click()
  }
  return card
}

async function waitForSignatureChange(page: Page, previous: string) {
  await expect.poll(() => firstPageSignature(page), { timeout: 20_000, intervals: [50] }).not.toBe(previous)
}

async function waitForDocumentSignatureChange(page: Page, previous: string[]) {
  await expect.poll(() => documentSignature(page), { timeout: 20_000, intervals: [50] }).not.toEqual(previous)
}

async function downloadedPdfText(page: Page) {
  const buffer = await downloadBuilderPdf(page)
  const extracted = await extractPdf(buffer)
  return { buffer, text: extracted.lines.join(' ') }
}

async function pasteIntoTextarea(locator: Locator, text: string) {
  await locator.click()
  await locator.evaluate((el: HTMLTextAreaElement, pasted: string) => {
    el.focus()
    el.select()
    const dt = new DataTransfer()
    dt.setData('text/plain', pasted)
    const pasteEvent = new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })
    el.dispatchEvent(pasteEvent)
  }, text)
  // Trigger standard input update as browsers apply pasted text into the value.
  await locator.fill(text)
}

test('multiline typing, editing, pasting, featured skills, and live PDF updates work end-to-end', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await seedStorage(page, {})
  await page.goto('/builder')

  await page.getByLabel('Full Name').fill('Ada Lovelace')
  await page.getByLabel('Email').fill('ada@example.org')
  const workCard = await expandSection(page, 'Work Experience')
  await workCard.getByRole('button', { name: 'Add Experience' }).click()
  await workCard.getByLabel('Company').first().fill('Analytical Engines Ltd')
  await workCard.getByLabel('Role').first().fill('Lead Mathematician')

  await waitForFirstPreview(page)
  let sig = await firstPageSignature(page)

  await expandSection(page, 'Skills')
  const techArea = page.getByLabel('Technical Skills (One per line)')
  const softArea = page.getByLabel('Soft Skills (One per line)')

  // 1 & 8. Adding Technical Skills with spaces and Enter without losing newlines or focus.
  await techArea.click()
  await techArea.pressSequentially('Type Script')
  await techArea.press('Enter')
  await techArea.pressSequentially('React')
  await techArea.press('Enter')
  await techArea.pressSequentially('Node.js')

  await expect(techArea).toHaveValue('Type Script\nReact\nNode.js')
  await expect(techArea).toBeFocused()
  await waitForSignatureChange(page, sig)
  sig = await firstPageSignature(page)

  let pdf = await downloadedPdfText(page)
  expect(pdf.text).toContain('Technical Skills:')
  expect(pdf.text).toContain('Type Script, React, Node.js')

  // 2 & 10. Edit first, middle, and last entries in Technical Skills without reloading.
  await techArea.fill('TypeScript 5\nNext.js\nPostgreSQL')
  await expect(techArea).toHaveValue('TypeScript 5\nNext.js\nPostgreSQL')
  await waitForSignatureChange(page, sig)
  sig = await firstPageSignature(page)

  pdf = await downloadedPdfText(page)
  expect(pdf.text).toContain('TypeScript 5, Next.js, PostgreSQL')
  expect(pdf.text).not.toContain('Type Script')
  expect(pdf.text).not.toContain('Node.js')

  // 3. Remove a Technical Skill entry.
  await techArea.fill('TypeScript 5\nPostgreSQL')
  await waitForSignatureChange(page, sig)
  sig = await firstPageSignature(page)
  pdf = await downloadedPdfText(page)
  expect(pdf.text).toContain('TypeScript 5, PostgreSQL')
  expect(pdf.text).not.toContain('Next.js')

  // 4. Add Ways of Working / Soft Skills using spaces and Enter.
  await softArea.click()
  await softArea.pressSequentially('Clear communication')
  await softArea.press('Enter')
  await softArea.pressSequentially('Team mentoring')
  await expect(softArea).toHaveValue('Clear communication\nTeam mentoring')
  await waitForSignatureChange(page, sig)
  sig = await firstPageSignature(page)

  pdf = await downloadedPdfText(page)
  expect(pdf.text).toContain('Ways of Working:')
  expect(pdf.text).toContain('Clear communication, Team mentoring')

  // 5 & 6. Edit and remove a Ways of Working entry.
  await softArea.fill('Async collaboration\nCode review')
  await waitForSignatureChange(page, sig)
  sig = await firstPageSignature(page)
  pdf = await downloadedPdfText(page)
  expect(pdf.text).toContain('Async collaboration, Code review')
  expect(pdf.text).not.toContain('Clear communication')
  expect(pdf.text).not.toContain('Team mentoring')

  // 7. Add and edit Featured Skills character-by-character without losing focus.
  await page.getByRole('button', { name: 'Add Skill' }).click()
  const feat1 = page.getByLabel('Featured skill 1')
  await feat1.click()
  await feat1.pressSequentially('Systems Design', { delay: 20 })
  await expect(feat1).toHaveValue('Systems Design')
  await expect(feat1).toBeFocused()
  await waitForSignatureChange(page, sig)
  sig = await firstPageSignature(page)

  pdf = await downloadedPdfText(page)
  expect(pdf.text).toContain('Systems Design, TypeScript 5, PostgreSQL')

  // Edit existing Featured Skill character-by-character.
  await feat1.press('End')
  await feat1.pressSequentially(' Architecture')
  await expect(feat1).toHaveValue('Systems Design Architecture')
  await expect(feat1).toBeFocused()
  await waitForSignatureChange(page, sig)
  sig = await firstPageSignature(page)

  pdf = await downloadedPdfText(page)
  expect(pdf.text).toContain('Systems Design Architecture')

  // 9. Paste several skills with blank lines and surrounding whitespace.
  await pasteIntoTextarea(techArea, '  Docker  \r\n\r\n  Kubernetes \n Terraform  \n')
  await waitForSignatureChange(page, sig)
  sig = await firstPageSignature(page)

  await expect.poll(async () => {
    const raw = await readStorage(page, CV_STATE_KEY)
    return raw ? JSON.parse(raw).resume.skills.technical : null
  }).toEqual(['Docker', 'Kubernetes', 'Terraform'])

  pdf = await downloadedPdfText(page)
  expect(pdf.text).toContain('Systems Design Architecture, Docker, Kubernetes, Terraform')

  // 11. Remove all Skills entries and confirm Skills section disappears from PDF.
  await page.getByRole('button', { name: 'Remove skill' }).click()
  await techArea.fill('')
  await softArea.fill('')
  await waitForSignatureChange(page, sig)
  pdf = await downloadedPdfText(page)
  expect(pdf.text).not.toContain('Technical Skills:')
  expect(pdf.text).not.toContain('Ways of Working:')
  expect(pdf.text).not.toContain('Docker')
  expect(pdf.text).not.toContain('Async collaboration')
})

test('rapid consecutive skills edits while PDF generation is running let the latest edit win', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await openBuilderWithCV(page, cvPayload({ pages: 'many' }))
  await waitForFirstPreview(page)

  await expandSection(page, 'Skills')
  const techArea = page.getByLabel('Technical Skills (One per line)')
  const softArea = page.getByLabel('Soft Skills (One per line)')
  const initialDocs = await documentSignature(page)

  // Fire rapid consecutive updates back-to-back without waiting for intermediate cycles.
  for (let i = 1; i <= 6; i += 1) {
    await techArea.fill(`SkillWave${i}\nGraphQL\nRust`)
    await softArea.fill(`WorkflowWave${i}\nPair programming`)
  }

  await waitForDocumentSignatureChange(page, initialDocs)
  const pdf = await downloadedPdfText(page)
  expect(pdf.text).toContain('SkillWave6, GraphQL, Rust')
  expect(pdf.text).toContain('WorkflowWave6, Pair programming')
  expect(pdf.text).not.toContain('SkillWave1')
  expect(pdf.text).not.toContain('WorkflowWave1')
})

test('skills persist across reload, JSON backup/import, embedded PDF restore, Analyzer navigation, Zoom/Fit, visibility, mobile, and multi-tab protection', async ({ page, context, browser }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await openBuilderWithCV(page)
  await waitForFirstPreview(page)

  await expandSection(page, 'Skills')
  const techArea = page.getByLabel('Technical Skills (One per line)')
  const softArea = page.getByLabel('Soft Skills (One per line)')

  let sig = await firstPageSignature(page)
  await techArea.fill('Rust\nWebAssembly\nPostgreSQL')
  await softArea.fill('Technical leadership\nIncident review')
  await waitForSignatureChange(page, sig)
  sig = await firstPageSignature(page)

  // Zoom and Fit controls preserve the updated preview.
  const toolbar = page.getByRole('toolbar', { name: 'PDF preview controls' })
  await toolbar.getByRole('button', { name: 'Zoom in PDF preview' }).click()
  await toolbar.getByRole('button', { name: 'Fit PDF preview to panel' }).click()
  await expect(techArea).toHaveValue('Rust\nWebAssembly\nPostgreSQL')

  // Section visibility toggle hides and restores Skills in the PDF.
  const skillsCard = sectionCard(page, 'Skills')
  await skillsCard.getByRole('button', { name: 'Hide section from PDF' }).click()
  await waitForSignatureChange(page, sig)
  sig = await firstPageSignature(page)
  let pdf = await downloadedPdfText(page)
  expect(pdf.text).not.toContain('WebAssembly')
  expect(pdf.text).not.toContain('Incident review')

  await skillsCard.getByRole('button', { name: 'Show section in PDF' }).click()
  await waitForSignatureChange(page, sig)
  pdf = await downloadedPdfText(page)
  expect(pdf.text).toContain('Rust, WebAssembly, PostgreSQL')
  expect(pdf.text).toContain('Technical leadership, Incident review')

  // Page reload restores saved Skills into editors and PDF.
  await page.reload()
  await waitForFirstPreview(page)
  await expandSection(page, 'Skills')
  await expect(page.getByLabel('Technical Skills (One per line)')).toHaveValue('Rust\nWebAssembly\nPostgreSQL')
  await expect(page.getByLabel('Soft Skills (One per line)')).toHaveValue('Technical leadership\nIncident review')

  // Switch to Analyzer and return to Builder.
  await page.getByRole('link', { name: 'Analyze', exact: true }).click()
  await expect(page).toHaveURL(/\/analyzer/)
  await page.getByRole('link', { name: 'Builder', exact: true }).click()
  await expect(page).toHaveURL(/\/builder/)
  await waitForFirstPreview(page)
  await expandSection(page, 'Skills')
  await expect(page.getByLabel('Technical Skills (One per line)')).toHaveValue('Rust\nWebAssembly\nPostgreSQL')

  // JSON backup contains exact Skills arrays.
  const jsonDownloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export', exact: true }).click()
  const jsonDownload = await jsonDownloadPromise
  const jsonBuffer = await readFile((await jsonDownload.path())!)
  const parsedBackup = JSON.parse(jsonBuffer.toString('utf8'))
  expect(parsedBackup.resume.skills.technical).toEqual(['Rust', 'WebAssembly', 'PostgreSQL'])
  expect(parsedBackup.resume.skills.soft).toEqual(['Technical leadership', 'Incident review'])

  // Export PDF with embedded session for restore verification.
  const exportedPdf = await downloadedPdfText(page)

  // Multi-tab conflict protection: editing in `page` triggers conflict notice in `tab2` rather than silent overwrite.
  const tab2 = await context.newPage()
  await tab2.setViewportSize({ width: 1440, height: 900 })
  await tab2.goto('/builder')
  await waitForFirstPreview(tab2)
  await expandSection(tab2, 'Skills')
  await expect(tab2.getByLabel('Technical Skills (One per line)')).toHaveValue('Rust\nWebAssembly\nPostgreSQL')

  await page.getByLabel('Technical Skills (One per line)').fill('Rust\nWebAssembly\nPostgreSQL\nElixir')
  await expect(tab2.getByText(/changed in another tab/i)).toBeVisible({ timeout: 10_000 })
  await tab2.close()

  // Mobile panel navigation: edit skills while Preview is hidden, then switch to Preview and verify update.
  await page.setViewportSize({ width: 390, height: 844 })
  await showEditPanel(page)
  await page.getByLabel('Technical Skills (One per line)').fill('MobileSkillA\nMobileSkillB')
  await showPreviewPanel(page)
  await waitForFirstPreview(page)
  const mobilePdf = await downloadedPdfText(page)
  expect(mobilePdf.text).toContain('MobileSkillA, MobileSkillB')

  // Import JSON backup and restore embedded PDF session in a clean isolated browser context.
  const cleanContext = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const freshPage = await cleanContext.newPage()
  await freshPage.goto('/builder')
  await freshPage.getByRole('button', { name: 'Import', exact: true }).click()
  await freshPage.getByLabel('Choose a JSON backup or PDF resume to import').setInputFiles({
    name: 'cvforge-backup.json',
    mimeType: 'application/json',
    buffer: jsonBuffer,
  })
  await expect(freshPage.getByText('Valid Backup Found')).toBeVisible()
  await freshPage.getByRole('button', { name: 'Replace current CV & Restore' }).click()
  await waitForFirstPreview(freshPage)
  await expandSection(freshPage, 'Skills')
  await expect(freshPage.getByLabel('Technical Skills (One per line)')).toHaveValue('Rust\nWebAssembly\nPostgreSQL')
  await expect(freshPage.getByLabel('Soft Skills (One per line)')).toHaveValue('Technical leadership\nIncident review')

  // Modify skills in freshPage, then restore from the exported PDF embedded session.
  await freshPage.getByLabel('Technical Skills (One per line)').fill('TemporarySkill')
  await freshPage.getByRole('button', { name: 'Import', exact: true }).click()
  await freshPage.getByLabel('Choose a JSON backup or PDF resume to import').setInputFiles({
    name: 'cvforge-export.pdf',
    mimeType: 'application/pdf',
    buffer: exportedPdf.buffer,
  })
  await expect(freshPage.getByText('CVForge Session Detected')).toBeVisible({ timeout: 20_000 })
  await freshPage.getByRole('button', { name: 'Restore Embedded Session' }).click()
  await expect(freshPage.getByLabel('Technical Skills (One per line)')).toHaveValue('Rust\nWebAssembly\nPostgreSQL')
  await expect(freshPage.getByLabel('Soft Skills (One per line)')).toHaveValue('Technical leadership\nIncident review')
  await cleanContext.close()
})
