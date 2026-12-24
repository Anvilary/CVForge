import { Fragment } from 'react'
import { View } from '@react-pdf/renderer'
import { type CVState } from '@/features/cv/model/types'
import { cleanText, formatDateRange, joinNonEmpty } from '@/shared/utils/resume-formatting'
import { ResumePdfEntry } from './ResumePdfEntry'
import { ResumePdfSection } from './ResumePdfSection'
import { renderDescription } from './renderDescription'
import { hasWorkContent } from './resumePdfContentGuards'
import { type createResumePdfStyles } from './resumePdfStyles'

type Styles = ReturnType<typeof createResumePdfStyles>

export function ResumePdfWorkSection({ state, styles }: { state: CVState; styles: Styles }) {
  const { settings } = state
  const items = state.resume.workExperience.filter((item) => hasWorkContent(item, settings.bulletVisibility.workExperience))
  if (items.length === 0) return null
  const [first, ...rest] = items
  const firstDescription = renderDescription(first.bullets, settings.descriptionMode.workExperience, settings.bulletVisibility.workExperience, styles)
  const firstIsLast = rest.length === 0
  const firstEntry = (
    <ResumePdfEntry
      title={cleanText(first.role)}
      organization={cleanText(first.company)}
      organizationLink={first.companyLink}
      subtitle={joinNonEmpty([first.location])}
      dates={formatDateRange(first.startDate, first.endDate, first.isCurrent)}
      styles={styles}
    />
  )

  return (
    <ResumePdfSection
      title={settings.sectionTitles.workExperience}
      styles={styles}
      headerStyle={settings.sectionHeaderStyle}
      lead={firstDescription ? firstEntry : <View style={firstIsLast ? undefined : styles.workEntryGroup}>{firstEntry}</View>}
      leadMinPresenceAhead={firstDescription ? 28 : undefined}
    >
      {firstDescription && (
        <View style={firstIsLast ? undefined : styles.workEntryGroup}>
          {firstDescription}
        </View>
      )}
      {rest.map((item, index) => {
        const isLast = index === rest.length - 1
        const description = renderDescription(item.bullets, settings.descriptionMode.workExperience, settings.bulletVisibility.workExperience, styles)
        if (!description) {
          return (
            <View key={item.id} style={isLast ? undefined : styles.workEntryGroup}>
              <ResumePdfEntry
                title={cleanText(item.role)}
                organization={cleanText(item.company)}
                organizationLink={item.companyLink}
                subtitle={joinNonEmpty([item.location])}
                dates={formatDateRange(item.startDate, item.endDate, item.isCurrent)}
                styles={styles}
              />
            </View>
          )
        }
        return (
          <Fragment key={item.id}>
            <ResumePdfEntry
              title={cleanText(item.role)}
              organization={cleanText(item.company)}
              organizationLink={item.companyLink}
              subtitle={joinNonEmpty([item.location])}
              dates={formatDateRange(item.startDate, item.endDate, item.isCurrent)}
              minPresenceAhead={28}
              styles={styles}
            />
            <View style={isLast ? undefined : styles.workEntryGroup}>
              {description}
            </View>
          </Fragment>
        )
      })}
    </ResumePdfSection>
  )
}
