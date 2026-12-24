import { StyleSheet } from '@react-pdf/renderer'
import { type Settings } from '@/features/cv/model/types'
import { PAGE_PADDING_HORIZONTAL, PAGE_PADDING_VERTICAL } from './resumePdfGeometry'
import { resolveDateFont, resolvePdfFont } from './resumePdfFontHelpers'
import {
  clampPdfSetting,
  compact,
  MAX_PDF_LINE_HEIGHT,
  MIN_PDF_LINE_HEIGHT,
  scaleBulletRowMargin,
  scaleSpacing,
} from './resumePdfLayoutHelpers'

export function createResumePdfStyles(settings: Settings) {
  const fontFamily = resolvePdfFont(settings.fontFamily)
  const bodySize = compact(settings.fontSize, -0.5, 9, 12)
  const nameSize = compact(settings.nameFontSize, 2, 16, 26)
  const contactSize = compact(bodySize, -1, 8, 10.5)
  const dateSize = compact(bodySize, -1.5, 8, 10)
  const headingSize = compact(settings.sectionHeadingSize, -1.5, 8.5, 11)
  const lineHeight = compact(settings.lineHeight, 0, MIN_PDF_LINE_HEIGHT, MAX_PDF_LINE_HEIGHT)
  const sectionSpacing = scaleSpacing(settings.sectionSpacing, 0.6, 0, 30)
  const profileSpacing = scaleSpacing(settings.profileSpacing, 0.8, 0, 32)

  const pageMarginX = clampPdfSetting(settings.pageMarginX, PAGE_PADDING_HORIZONTAL, 24, 72)
  const pageMarginY = clampPdfSetting(settings.pageMarginY, PAGE_PADDING_VERTICAL, 20, 64)
  const sectionHeadingGap = clampPdfSetting(settings.sectionHeadingGap, 6, 2, 16)
  const headerAlignment = settings.headerAlignment === 'center' ? 'center' : 'left'
  const sectionHeaderStyle = settings.sectionHeaderStyle ?? 'accent'

  const topBarHeight = clampPdfSetting(settings.topBarHeight, 3, 0, 16)
  const contactGap = clampPdfSetting(settings.contactGap, 14, 0, 24)
  const summaryGap = clampPdfSetting(settings.summaryGap, 8, 0, 20)
  const titleMetaGap = clampPdfSetting(settings.titleMetaGap, 1, 0, 10)
  const descriptionGap = clampPdfSetting(settings.descriptionGap, 3, 0, 12)
  const workEntryGap = clampPdfSetting(settings.workEntryGap, 8, 0, 24)
  const educationEntryGap = clampPdfSetting(settings.educationEntryGap, 8, 0, 24)
  const projectEntryGap = clampPdfSetting(settings.projectEntryGap, 8, 0, 24)
  const languageLineHeight = compact(settings.languageLineHeight ?? lineHeight, 0, MIN_PDF_LINE_HEIGHT, MAX_PDF_LINE_HEIGHT)
  const bulletRowMarginBottom = settings.bulletGap !== undefined
    ? clampPdfSetting(settings.bulletGap, scaleBulletRowMargin(lineHeight), 0, 8)
    : scaleBulletRowMargin(lineHeight)
  // Wide enough for the bullet glyph in every core font (Courier is 0.6 em).
  const bulletMarkerWidth = Math.ceil(bodySize * 0.6)

  return StyleSheet.create({
    page: {
      paddingTop: pageMarginY,
      paddingRight: pageMarginX,
      paddingBottom: pageMarginY,
      paddingLeft: pageMarginX,
      fontFamily,
      fontSize: bodySize,
      lineHeight,
      color: '#111418',
    },
    contentBounds: {
      width: '100%',
      maxWidth: '100%',
      minWidth: 0,
    },
    accentRule: {
      height: topBarHeight,
      backgroundColor: settings.themeColor,
      marginTop: -pageMarginY,
      marginRight: -pageMarginX,
      marginBottom: Math.max(0, pageMarginY - topBarHeight),
      marginLeft: -pageMarginX,
    },
    header: {
      width: '100%',
      maxWidth: '100%',
      minWidth: 0,
      marginBottom: profileSpacing,
    },
    name: {
      width: '100%',
      maxWidth: '100%',
      minWidth: 0,
      fontSize: nameSize,
      fontWeight: 600,
      color: '#111418',
      lineHeight: 1.1,
      letterSpacing: -0.2,
      textAlign: headerAlignment === 'center' ? 'center' : 'left',
      marginBottom: 8,
    },
    contactWrap: {
      width: '100%',
      maxWidth: '100%',
      minWidth: 0,
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: headerAlignment === 'center' ? 'center' : 'space-between',
      rowGap: 3,
      columnGap: contactGap,
    },
    contactItem: {
      maxWidth: '100%',
      minWidth: 0,
      flexDirection: 'row',
      alignItems: 'center',
      flexShrink: 1,
      gap: 5,
      fontSize: contactSize,
      color: '#3D4250',
      lineHeight: 1.2,
    },
    contactIcon: {
      width: 8,
      height: 8,
      flexShrink: 0,
    },
    contactValue: {
      minWidth: 0,
      flexShrink: 1,
      fontSize: contactSize,
      color: '#3D4250',
      textDecoration: 'none',
      lineHeight: 1.2,
    },
    link: {
      color: settings.themeColor,
      textDecoration: 'none',
    },
    summary: {
      width: '100%',
      maxWidth: '100%',
      minWidth: 0,
      fontSize: bodySize,
      color: '#3D4250',
      lineHeight,
      marginTop: summaryGap,
    },
    section: {
      width: '100%',
      maxWidth: '100%',
      minWidth: 0,
      marginTop: sectionSpacing,
    },
    sectionHeader: {
      width: '100%',
      maxWidth: '100%',
      minWidth: 0,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginBottom: sectionHeadingGap,
      ...(sectionHeaderStyle === 'rule'
        ? {
            borderBottomWidth: 1,
            borderBottomColor: settings.themeColor,
            paddingBottom: 2.5,
          }
        : {}),
    },
    sectionTick: {
      width: 4,
      height: 4,
      backgroundColor: settings.themeColor,
      flexShrink: 0,
    },
    sectionTitleText: {
      minWidth: 0,
      flexShrink: 1,
      fontSize: headingSize,
      color: sectionHeaderStyle === 'accent' ? '#111418' : settings.themeColor,
      fontWeight: 600,
      // No letterSpacing: tracking is written as a gap between every glyph, which
      // text extractors read as spaces ("E X P E R I E N C E").
      textTransform: 'uppercase',
    },
    sectionRule: {
      height: 0.5,
      minWidth: 0,
      flexBasis: 0,
      flexGrow: 1,
      flexShrink: 1,
      backgroundColor: '#D6D9DE',
      marginLeft: 4,
    },
    workEntryGroup: { width: '100%', maxWidth: '100%', minWidth: 0, marginBottom: workEntryGap },
    educationEntryGroup: { width: '100%', maxWidth: '100%', minWidth: 0, marginBottom: educationEntryGap },
    projectEntryGroup: { width: '100%', maxWidth: '100%', minWidth: 0, marginBottom: projectEntryGap },
    entry: { width: '100%', maxWidth: '100%', minWidth: 0 },
    entryRow: {
      width: '100%',
      maxWidth: '100%',
      minWidth: 0,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      gap: 12,
    },
    entryTitle: {
      width: 0,
      fontSize: bodySize,
      fontWeight: 600,
      color: '#111418',
      minWidth: 0,
      flexBasis: 0,
      flexGrow: 1,
      flexShrink: 1,
      lineHeight: compact(lineHeight, -0.2, MIN_PDF_LINE_HEIGHT, 1.6),
    },
    entryTitleLink: {
      fontWeight: 600,
      color: settings.themeColor,
      textDecoration: 'none',
    },
    entryOrg: {
      fontWeight: 400,
      color: '#3D4250',
    },
    entryOrgLink: {
      fontWeight: 400,
      color: settings.themeColor,
      textDecoration: 'none',
    },
    entryDates: {
      maxWidth: '35%',
      minWidth: 0,
      fontFamily: resolveDateFont(fontFamily),
      fontSize: dateSize,
      color: '#6B7280',
      flexShrink: 1,
      lineHeight: 1.25,
    },
    entrySubtitle: {
      width: '100%',
      maxWidth: '100%',
      minWidth: 0,
      fontSize: contactSize,
      color: '#6B7280',
      lineHeight: compact(lineHeight, -0.15, MIN_PDF_LINE_HEIGHT, 1.6),
      marginTop: titleMetaGap,
      marginBottom: 3,
    },
    bulletList: {
      width: '100%',
      maxWidth: '100%',
      minWidth: 0,
      marginTop: descriptionGap,
    },
    bulletRow: {
      width: '100%',
      maxWidth: '100%',
      minWidth: 0,
      flexDirection: 'row',
      gap: 4,
      marginBottom: bulletRowMarginBottom,
    },
    bulletMarker: {
      width: bulletMarkerWidth,
      flexShrink: 0,
      fontSize: bodySize,
      color: '#6B7280',
      lineHeight,
    },
    bulletText: {
      width: 0,
      minWidth: 0,
      flexBasis: 0,
      fontSize: bodySize,
      flexGrow: 1,
      flexShrink: 1,
      color: '#111418',
      lineHeight,
    },
    paragraph: {
      width: '100%',
      maxWidth: '100%',
      minWidth: 0,
      fontSize: bodySize,
      marginTop: descriptionGap,
      color: '#111418',
      lineHeight,
    },
    skillRow: {
      width: '100%',
      maxWidth: '100%',
      minWidth: 0,
      flexDirection: 'row',
      gap: 10,
      marginBottom: 4,
    },
    skillRowLast: {
      width: '100%',
      maxWidth: '100%',
      minWidth: 0,
      flexDirection: 'row',
      gap: 10,
    },
    skillLabel: {
      width: 110,
      minWidth: 0,
      flexShrink: 0,
      fontSize: contactSize,
      fontWeight: 500,
      color: '#3D4250',
      lineHeight,
      paddingTop: 1.5,
      letterSpacing: 0.2,
    },
    skillValues: {
      width: 0,
      minWidth: 0,
      flexBasis: 0,
      fontSize: bodySize,
      flexGrow: 1,
      flexShrink: 1,
      color: '#111418',
      lineHeight,
    },
    languageList: {
      width: '100%',
      maxWidth: '100%',
      minWidth: 0,
      flexDirection: 'column',
      gap: 0,
    },
    languageText: {
      width: '100%',
      maxWidth: '100%',
      minWidth: 0,
      fontSize: bodySize,
      color: '#111418',
      lineHeight: languageLineHeight,
    },
    languageProf: {
      color: '#6B7280',
      fontSize: contactSize,
    },
  })
}
