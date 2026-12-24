import { Fragment } from 'react'
import { View } from '@react-pdf/renderer'
import { type CVState } from '@/features/cv/model/types'
import { cleanText, formatDateRange } from '@/shared/utils/resume-formatting'
import { ResumePdfEntry } from './ResumePdfEntry'
import { ResumePdfSection } from './ResumePdfSection'
import { renderDescription } from './renderDescription'
import { hasProjectContent } from './resumePdfContentGuards'
import { type createResumePdfStyles } from './resumePdfStyles'

type Styles = ReturnType<typeof createResumePdfStyles>

export function ResumePdfProjectSection({ state, styles }: { state: CVState; styles: Styles }) {
  const { settings } = state
  const items = state.resume.projects.filter((item) => hasProjectContent(item, settings.bulletVisibility.projects))
  if (items.length === 0) return null
  const [first, ...rest] = items
  const firstDescription = renderDescription(first.bullets, settings.descriptionMode.projects, settings.bulletVisibility.projects, styles)
  const firstIsLast = rest.length === 0
  const firstEntry = (
    <ResumePdfEntry
      title={cleanText(first.name)}
      titleLink={first.link}
      subtitle={cleanText(first.link)}
      dates={formatDateRange(first.startDate, first.endDate)}
      styles={styles}
    />
  )

  return (
    <ResumePdfSection
      title={settings.sectionTitles.projects}
      styles={styles}
      headerStyle={settings.sectionHeaderStyle}
      lead={firstDescription ? firstEntry : <View style={firstIsLast ? undefined : styles.projectEntryGroup}>{firstEntry}</View>}
      leadMinPresenceAhead={firstDescription ? 28 : undefined}
    >
      {firstDescription && (
        <View style={firstIsLast ? undefined : styles.projectEntryGroup}>
          {firstDescription}
        </View>
      )}
      {rest.map((item, index) => {
        const isLast = index === rest.length - 1
        const description = renderDescription(item.bullets, settings.descriptionMode.projects, settings.bulletVisibility.projects, styles)
        if (!description) {
          return (
            <View key={item.id} style={isLast ? undefined : styles.projectEntryGroup}>
              <ResumePdfEntry
                title={cleanText(item.name)}
                titleLink={item.link}
                subtitle={cleanText(item.link)}
                dates={formatDateRange(item.startDate, item.endDate)}
                styles={styles}
              />
            </View>
          )
        }
        return (
          <Fragment key={item.id}>
            <ResumePdfEntry
              title={cleanText(item.name)}
              titleLink={item.link}
              subtitle={cleanText(item.link)}
              dates={formatDateRange(item.startDate, item.endDate)}
              minPresenceAhead={28}
              styles={styles}
            />
            <View style={isLast ? undefined : styles.projectEntryGroup}>
              {description}
            </View>
          </Fragment>
        )
      })}
    </ResumePdfSection>
  )
}
