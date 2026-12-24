import { beforeEach, describe, expect, it, vi } from 'vitest'
import { defaultCVState, defaultSettings } from '@/features/cv/model/defaults'
import { parseCVState } from '@/features/cv/model/parse'
import { type CVState } from '@/features/cv/model/types'
import {
  lineHeightToLineSpacing,
  lineSpacingToLineHeight,
  scaleBulletRowMargin,
  MIN_PDF_LINE_HEIGHT,
  ZERO_GAP_PDF_LINE_HEIGHT,
  DEFAULT_PDF_LINE_HEIGHT,
  MAX_PDF_LINE_HEIGHT,
} from '@/features/resume-pdf/resumePdfLayoutHelpers'
import { createResumePdfStyles } from '@/features/resume-pdf/resumePdfStyles'
import { importCVState } from '@/features/import-export/importCVState'
import { storage } from '@/features/cv/persistence/storage'

describe('Typography and spacing freedom', () => {
  beforeEach(() => {
    vi.unstubAllGlobals()
  })

  describe('A. Mapping and conversion behavior', () => {
    it('maps user-facing Line Spacing 0 to validated MIN_PDF_LINE_HEIGHT (0.7)', () => {
      expect(MIN_PDF_LINE_HEIGHT).toBe(0.7)
      expect(ZERO_GAP_PDF_LINE_HEIGHT).toBe(0.7)
      expect(DEFAULT_PDF_LINE_HEIGHT).toBe(1.5)
      expect(MAX_PDF_LINE_HEIGHT).toBe(2.0)
      expect(lineSpacingToLineHeight(0)).toBe(0.7)
    })

    it('interpolates intermediate and default values smoothly', () => {
      expect(lineSpacingToLineHeight(0.05)).toBe(0.78)
      expect(lineSpacingToLineHeight(0.1)).toBe(0.86)
      expect(lineSpacingToLineHeight(0.25)).toBe(1.1)
      expect(lineSpacingToLineHeight(0.5)).toBe(1.5)
      expect(lineSpacingToLineHeight(0.75)).toBe(1.75)
      expect(lineSpacingToLineHeight(1.0)).toBe(2.0)
    })

    it('inverts internal lineHeight values back to user-facing Line Spacing', () => {
      expect(lineHeightToLineSpacing(0.7)).toBe(0)
      expect(lineHeightToLineSpacing(0.78)).toBe(0.05)
      expect(lineHeightToLineSpacing(0.86)).toBe(0.1)
      expect(lineHeightToLineSpacing(1.1)).toBe(0.25)
      expect(lineHeightToLineSpacing(1.5)).toBe(0.5)
      expect(lineHeightToLineSpacing(1.75)).toBe(0.75)
      expect(lineHeightToLineSpacing(2.0)).toBe(1.0)
    })

    it('defensively clamps out-of-range or non-finite inputs', () => {
      expect(lineSpacingToLineHeight(-0.5)).toBe(0.7)
      expect(lineSpacingToLineHeight(1.5)).toBe(2.0)
      expect(lineSpacingToLineHeight(Number.NaN)).toBe(1.5)

      expect(lineHeightToLineSpacing(0.5)).toBe(0)
      expect(lineHeightToLineSpacing(2.5)).toBe(1.0)
      expect(lineHeightToLineSpacing(Number.NaN)).toBe(0.5)
    })

    it('handles legacy and transitional lineHeight values gracefully', () => {
      // Legacy minimum 0.85 maps smoothly to ~0.09 in UI
      expect(lineHeightToLineSpacing(0.85)).toBe(0.09)
      // Transitional 1.0 maps to ~0.19 in UI
      expect(lineHeightToLineSpacing(1.0)).toBe(0.19)
      // Historical default 1.5 maps to exactly 0.5
      expect(lineHeightToLineSpacing(1.5)).toBe(0.5)
    })
  })

  describe('B. Bullet spacing scaling', () => {
    it('scales bullet margin smoothly from 0pt at tightest to 1pt at default', () => {
      expect(scaleBulletRowMargin(0.7)).toBe(0)
      expect(scaleBulletRowMargin(1.1)).toBe(0.5)
      expect(scaleBulletRowMargin(1.5)).toBe(1.0)
      expect(scaleBulletRowMargin(1.75)).toBe(1.5)
      expect(scaleBulletRowMargin(2.0)).toBe(2.0)
    })

    it('clamps bullet margin defensively on non-finite or out-of-range values', () => {
      expect(scaleBulletRowMargin(Number.NaN)).toBe(1.0)
      expect(scaleBulletRowMargin(0.2)).toBe(0)
      expect(scaleBulletRowMargin(3.0)).toBe(2.0)
    })
  })

  describe('C. Existing saved state compatibility', () => {
    it('loads a legacy CV with lineHeight 1.5 and computes display Line Spacing 0.5', () => {
      const savedCV = JSON.parse(JSON.stringify(defaultCVState)) as CVState
      savedCV.settings.lineHeight = 1.5

      const parsed = parseCVState(savedCV)
      expect(parsed).not.toBeNull()
      expect(parsed!.settings.lineHeight).toBe(1.5)
      expect(lineHeightToLineSpacing(parsed!.settings.lineHeight)).toBe(0.5)
    })

    it('retains stored lineHeight 1.5 on default settings reset', () => {
      expect(defaultSettings.lineHeight).toBe(1.5)
      expect(lineHeightToLineSpacing(defaultSettings.lineHeight)).toBe(0.5)
    })
  })

  describe('D. PDF style behavior with internal lineHeight 0.7', () => {
    it('allows page, bullets, paragraphs, and multi-line text to reach 0.7 without hidden floors', () => {
      const styles = createResumePdfStyles({
        ...defaultSettings,
        lineHeight: 0.7,
        languageLineHeight: 0.7,
      })

      expect(styles.page.lineHeight).toBe(0.7)
      expect(styles.bulletText.lineHeight).toBe(0.7)
      expect(styles.bulletText.fontSize).toBe(10.5)
      expect(styles.paragraph.lineHeight).toBe(0.7)
      expect(styles.paragraph.fontSize).toBe(10.5)
      expect(styles.summary.lineHeight).toBe(0.7)
      expect(styles.summary.fontSize).toBe(10.5)
      expect(styles.skillLabel.lineHeight).toBe(0.7)
      expect(styles.skillValues.lineHeight).toBe(0.7)
      expect(styles.skillValues.fontSize).toBe(10.5)
      expect(styles.entryTitle.lineHeight).toBe(0.7)
      expect(styles.entryTitle.fontSize).toBe(10.5)
      expect(styles.entrySubtitle.lineHeight).toBe(0.7)
      expect(styles.languageText.lineHeight).toBe(0.7)
      expect(styles.languageText.fontSize).toBe(10.5)
    })

    it('sets bulletRow marginBottom to 0 at Line Spacing 0', () => {
      const styles = createResumePdfStyles({
        ...defaultSettings,
        lineHeight: 0.7,
      })

      expect(styles.bulletRow.marginBottom).toBe(0)
    })

    it('keeps the bullet glyph on the first text line at compressed lineHeight', () => {
      const tightStyles = createResumePdfStyles({
        ...defaultSettings,
        lineHeight: 0.7,
      })
      const defaultStyles = createResumePdfStyles({
        ...defaultSettings,
        lineHeight: 1.5,
      })

      // The marker is text set in the same size and line height as the bullet text,
      // so the two share a baseline at any line spacing.
      for (const styles of [tightStyles, defaultStyles]) {
        expect(styles.bulletMarker.lineHeight).toBe(styles.bulletText.lineHeight)
        expect(styles.bulletMarker.fontSize).toBe(styles.bulletText.fontSize)
      }
    })
  })

  describe('E. Zero spacing', () => {
    it('renders section spacing as genuinely 0 when sectionSpacing is 0', () => {
      const styles = createResumePdfStyles({
        ...defaultSettings,
        sectionSpacing: 0,
      })

      expect(styles.section.marginTop).toBe(0)
    })

    it('renders profile spacing as genuinely 0 when profileSpacing is 0', () => {
      const styles = createResumePdfStyles({
        ...defaultSettings,
        profileSpacing: 0,
      })

      expect(styles.header.marginBottom).toBe(0)
    })

    it('honors zero on all advanced spacing controls', () => {
      const styles = createResumePdfStyles({
        ...defaultSettings,
        topBarHeight: 0,
        contactGap: 0,
        summaryGap: 0,
        titleMetaGap: 0,
        descriptionGap: 0,
        workEntryGap: 0,
        educationEntryGap: 0,
        projectEntryGap: 0,
      })

      expect(styles.accentRule.height).toBe(0)
      expect(styles.contactWrap.columnGap).toBe(0)
      expect(styles.summary.marginTop).toBe(0)
      expect(styles.entrySubtitle.marginTop).toBe(0)
      expect(styles.bulletList.marginTop).toBe(0)
      expect(styles.paragraph.marginTop).toBe(0)
      expect(styles.workEntryGroup.marginBottom).toBe(0)
      expect(styles.educationEntryGroup.marginBottom).toBe(0)
      expect(styles.projectEntryGroup.marginBottom).toBe(0)
    })
    it('clamps out-of-range, negative, and non-finite advanced layout settings in PDF styles', () => {
      const tooHigh = createResumePdfStyles({
        ...defaultSettings,
        topBarHeight: 200,
        contactGap: 99,
        summaryGap: 99,
        titleMetaGap: 99,
        descriptionGap: 99,
        workEntryGap: 99,
        educationEntryGap: 99,
        projectEntryGap: 99,
      })

      expect(tooHigh.accentRule.height).toBe(16)
      expect(tooHigh.contactWrap.columnGap).toBe(24)
      expect(tooHigh.summary.marginTop).toBe(20)
      expect(tooHigh.entrySubtitle.marginTop).toBe(10)
      expect(tooHigh.bulletList.marginTop).toBe(12)
      expect(tooHigh.paragraph.marginTop).toBe(12)
      expect(tooHigh.workEntryGroup.marginBottom).toBe(24)
      expect(tooHigh.educationEntryGroup.marginBottom).toBe(24)
      expect(tooHigh.projectEntryGroup.marginBottom).toBe(24)

      const tooLow = createResumePdfStyles({
        ...defaultSettings,
        topBarHeight: -10,
        contactGap: -5,
        summaryGap: -5,
        titleMetaGap: -5,
        descriptionGap: -5,
        workEntryGap: -50,
        educationEntryGap: -10,
        projectEntryGap: -10,
      })

      expect(tooLow.accentRule.height).toBe(0)
      expect(tooLow.contactWrap.columnGap).toBe(0)
      expect(tooLow.summary.marginTop).toBe(0)
      expect(tooLow.entrySubtitle.marginTop).toBe(0)
      expect(tooLow.bulletList.marginTop).toBe(0)
      expect(tooLow.paragraph.marginTop).toBe(0)
      expect(tooLow.workEntryGroup.marginBottom).toBe(0)
      expect(tooLow.educationEntryGroup.marginBottom).toBe(0)
      expect(tooLow.projectEntryGroup.marginBottom).toBe(0)

      const nonFinite = createResumePdfStyles({
        ...defaultSettings,
        topBarHeight: Number.NaN,
        contactGap: Number.POSITIVE_INFINITY,
        summaryGap: Number.NaN,
        titleMetaGap: Number.NaN,
        descriptionGap: Number.NaN,
        workEntryGap: Number.NaN,
        educationEntryGap: Number.NaN,
        projectEntryGap: Number.NaN,
      })

      expect(nonFinite.accentRule.height).toBe(3)
      expect(nonFinite.contactWrap.columnGap).toBe(14)
      expect(nonFinite.summary.marginTop).toBe(8)
      expect(nonFinite.entrySubtitle.marginTop).toBe(1)
      expect(nonFinite.bulletList.marginTop).toBe(3)
      expect(nonFinite.workEntryGroup.marginBottom).toBe(8)
      expect(nonFinite.educationEntryGroup.marginBottom).toBe(8)
      expect(nonFinite.projectEntryGroup.marginBottom).toBe(8)
    })
  })

  describe('F. Defaults preservation', () => {
    it('maintains expected default spacings and typography values numerically and visually', () => {
      const styles = createResumePdfStyles(defaultSettings)

      expect(styles.section.marginTop).toBe(12)
      expect(styles.header.marginBottom).toBe(8)
      expect(styles.page.lineHeight).toBe(1.5)
      expect(styles.entryTitle.lineHeight).toBe(1.3)
      expect(styles.entrySubtitle.lineHeight).toBe(1.35)
      expect(styles.bulletRow.marginBottom).toBe(1.0)
      expect(styles.bulletMarker.lineHeight).toBe(styles.bulletText.lineHeight)
    })
  })

  describe('G. Persistence and backup preservation', () => {
    it('persists and restores custom Line Spacing 0 through storage and JSON import', async () => {
      const values = new Map<string, string>()
      vi.stubGlobal('window', {
        localStorage: {
          getItem: (key: string) => values.get(key) ?? null,
          setItem: (key: string, value: string) => values.set(key, value),
          removeItem: (key: string) => values.delete(key),
        },
      })

      const customState = JSON.parse(JSON.stringify(defaultCVState)) as CVState
      customState.settings.lineHeight = lineSpacingToLineHeight(0) // tightest optical-zero spacing (0.7)
      customState.settings.sectionSpacing = 0
      customState.settings.profileSpacing = 0

      expect(storage.setCVState(customState)).toBe(true)
      const restored = storage.getCVState()
      expect(restored).not.toBeNull()
      expect(restored!.settings.lineHeight).toBe(0.7)
      expect(lineHeightToLineSpacing(restored!.settings.lineHeight)).toBe(0)
      expect(restored!.settings.sectionSpacing).toBe(0)
      expect(restored!.settings.profileSpacing).toBe(0)

      const imported = await importCVState(new File([JSON.stringify(customState)], 'backup.json'))
      expect(imported.settings.lineHeight).toBe(0.7)
      expect(lineHeightToLineSpacing(imported.settings.lineHeight)).toBe(0)
      expect(imported.settings.sectionSpacing).toBe(0)
      expect(imported.settings.profileSpacing).toBe(0)
    })
  })
})


describe('Language layout and header contact distribution', () => {
  it('keeps languages inline by default and backfills the setting for older saved CVs', () => {
    expect(defaultSettings.languageLayout).toBe('inline')

    const legacy = JSON.parse(JSON.stringify(defaultCVState)) as Record<string, unknown>
    const settings = legacy.settings as Record<string, unknown>
    delete settings.languageLayout

    const parsed = parseCVState(legacy)
    expect(parsed).not.toBeNull()
    expect(parsed!.settings.languageLayout).toBe('inline')
  })

  it('preserves an explicit separate-row language layout', () => {
    const savedCV = JSON.parse(JSON.stringify(defaultCVState)) as CVState
    savedCV.settings.languageLayout = 'rows'

    const parsed = parseCVState(savedCV)
    expect(parsed).not.toBeNull()
    expect(parsed!.settings.languageLayout).toBe('rows')
  })

  it('distributes header contacts across the full printable width', () => {
    const styles = createResumePdfStyles(defaultSettings)

    expect(styles.contactWrap.width).toBe('100%')
    expect(styles.contactWrap.justifyContent).toBe('space-between')
    expect(styles.contactItem.flexShrink).toBe(1)
    expect(styles.contactItem.minWidth).toBe(0)
    expect(styles.contactValue.flexShrink).toBe(1)
    expect(styles.contactValue.minWidth).toBe(0)
  })

  it('backfills margin, heading gap, alignment, and heading style defaults for legacy CVs', () => {
    const legacy = JSON.parse(JSON.stringify(defaultCVState)) as Record<string, unknown>
    const settings = legacy.settings as Record<string, unknown>
    delete settings.pageMarginX
    delete settings.pageMarginY
    delete settings.sectionHeadingGap
    delete settings.headerAlignment
    delete settings.sectionHeaderStyle
    delete settings.bulletGap

    const parsed = parseCVState(legacy)
    expect(parsed).not.toBeNull()
    expect(parsed!.settings.pageMarginX).toBe(50)
    expect(parsed!.settings.pageMarginY).toBe(34)
    expect(parsed!.settings.sectionHeadingGap).toBe(6)
    expect(parsed!.settings.headerAlignment).toBe('left')
    expect(parsed!.settings.sectionHeaderStyle).toBe('accent')
    expect(parsed!.settings.bulletGap).toBeUndefined()
  })

  it('clamps margins, heading gap, and explicit bullet gap while preserving derived bullet spacing', () => {
    const clampedHigh = createResumePdfStyles({
      ...defaultSettings,
      pageMarginX: 150,
      pageMarginY: 120,
      sectionHeadingGap: 40,
      bulletGap: 25,
    })
    expect(clampedHigh.page.paddingLeft).toBe(72)
    expect(clampedHigh.page.paddingRight).toBe(72)
    expect(clampedHigh.page.paddingTop).toBe(64)
    expect(clampedHigh.page.paddingBottom).toBe(64)
    expect(clampedHigh.sectionHeader.marginBottom).toBe(16)
    expect(clampedHigh.bulletRow.marginBottom).toBe(8)

    const clampedLow = createResumePdfStyles({
      ...defaultSettings,
      pageMarginX: 4,
      pageMarginY: 4,
      sectionHeadingGap: 0,
      bulletGap: -5,
    })
    expect(clampedLow.page.paddingLeft).toBe(24)
    expect(clampedLow.page.paddingRight).toBe(24)
    expect(clampedLow.page.paddingTop).toBe(20)
    expect(clampedLow.page.paddingBottom).toBe(20)
    expect(clampedLow.sectionHeader.marginBottom).toBe(2)
    expect(clampedLow.bulletRow.marginBottom).toBe(0)

    const derived = createResumePdfStyles({
      ...defaultSettings,
      lineHeight: 1.5,
      bulletGap: undefined,
    })
    expect(derived.bulletRow.marginBottom).toBe(scaleBulletRowMargin(1.5))
  })

  it('centers header name and contact row when headerAlignment is center', () => {
    const centered = createResumePdfStyles({
      ...defaultSettings,
      headerAlignment: 'center',
      sectionHeaderStyle: 'rule',
    })
    expect(centered.name.textAlign).toBe('center')
    expect(centered.contactWrap.justifyContent).toBe('center')
    expect(centered.sectionHeader.borderBottomWidth).toBe(1)
    expect(centered.sectionTitleText.color).toBe(defaultSettings.themeColor)
  })
})
