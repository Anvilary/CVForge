import { Fragment } from 'react'
import { View } from '@react-pdf/renderer'
import { type CVState } from '@/features/cv/model/types'
import { cleanText, formatDateRange } from '@/shared/utils/resume-formatting'
import { ResumePdfEntry } from './ResumePdfEntry'
import { ResumePdfSection } from './ResumePdfSection'
import { renderDescription } from './renderDescription'
import { hasEducationContent } from './resumePdfContentGuards'
import { type createResumePdfStyles } from './resumePdfStyles'

type Styles = ReturnType<typeof createResumePdfStyles>

export function ResumePdfEducationSection({ state, styles }: { state: CVState; styles: Styles }) {
  const { settings } = state
  const items = state.resume.education.filter((item) => hasEducationContent(item, settings.bulletVisibility.education))
  if (items.length === 0) return null
  const [first, ...rest] = items
  const firstDescription = renderDescription(first.details, settings.descriptionMode.education, settings.bulletVisibility.education, styles)
  const firstIsLast = rest.length === 0
  const firstEntry = (
    <ResumePdfEntry
      title={cleanText(first.degree)}
      organization={cleanText(first.school)}
      subtitle={cleanText(first.location)}
      dates={formatDateRange(first.startDate, first.endDate)}
      styles={styles}
    />
  )

  return (
    <ResumePdfSection
      title={settings.sectionTitles.education}
      styles={styles}
      headerStyle={settings.sectionHeaderStyle}
      lead={firstDescription ? firstEntry : <View style={firstIsLast ? undefined : styles.educationEntryGroup}>{firstEntry}</View>}
      leadMinPresenceAhead={firstDescription ? 28 : undefined}
    >
      {firstDescription && (
        <View style={firstIsLast ? undefined : styles.educationEntryGroup}>
          {firstDescription}
        </View>
      )}
      {rest.map((item, index) => {
        const isLast = index === rest.length - 1
        const description = renderDescription(item.details, settings.descriptionMode.education, settings.bulletVisibility.education, styles)
        if (!description) {
          return (
            <View key={item.id} style={isLast ? undefined : styles.educationEntryGroup}>
              <ResumePdfEntry
                title={cleanText(item.degree)}
                organization={cleanText(item.school)}
                subtitle={cleanText(item.location)}
                dates={formatDateRange(item.startDate, item.endDate)}
                styles={styles}
              />
            </View>
          )
        }
        return (
          <Fragment key={item.id}>
            <ResumePdfEntry
              title={cleanText(item.degree)}
              organization={cleanText(item.school)}
              subtitle={cleanText(item.location)}
              dates={formatDateRange(item.startDate, item.endDate)}
              minPresenceAhead={28}
              styles={styles}
            />
            <View style={isLast ? undefined : styles.educationEntryGroup}>
              {description}
            </View>
          </Fragment>
        )
      })}
    </ResumePdfSection>
  )
}
