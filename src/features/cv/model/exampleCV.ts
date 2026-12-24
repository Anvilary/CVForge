import { defaultSettings } from './defaults'
import { type CVState } from './types'
import { CURRENT_CV_SCHEMA_VERSION } from './version'

export function createExampleCV(): CVState {
  return {
    schemaVersion: CURRENT_CV_SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
    resume: {
      profile: {
        name: 'Clara Mendes',
        email: 'clara.mendes@example.org',
        phone: '+351 912 345 678',
        location: 'Lisbon, Portugal',
        website: 'https://claramendes.dev',
        github: 'github.com/claramendes',
        linkedin: 'linkedin.com/in/claramendes',
        summary:
          'Senior software engineer with 6+ years of experience designing reliable payment, logistics, and platform services in Go, TypeScript, and PostgreSQL. Focused on measurable performance gains, clear technical writing, and calm incident response.',
      },
      workExperience: [
        {
          id: 'example-work-1',
          company: 'Tagus Systems',
          companyLink: 'https://tagussystems.example.org',
          role: 'Senior Backend Engineer',
          location: 'Lisbon, Portugal',
          startDate: 'Mar 2022',
          endDate: 'Present',
          isCurrent: true,
          bullets: [
            'Redesigned checkout webhook processing in Go and PostgreSQL, cutting p95 latency by 42% across 1.2M daily events.',
            'Led zero-downtime migration of the billing ledger to an isolated service, saving 14 hours per month in incident triage.',
            'Mentored 4 mid-level engineers through RFC reviews and automated on-call runbooks.',
          ],
        },
        {
          id: 'example-work-2',
          company: 'Atlantic Retail Tech',
          role: 'Software Engineer',
          location: 'Porto, Portugal',
          startDate: 'Jun 2019',
          endDate: 'Feb 2022',
          isCurrent: false,
          bullets: [
            'Built inventory sync APIs serving 380 retail stores with 99.95% uptime during peak seasonal traffic.',
            'Reduced nightly warehouse batch runtimes from 95 minutes to 18 minutes by indexing hot queries and batching writes.',
          ],
        },
      ],
      education: [
        {
          id: 'example-edu-1',
          school: 'Instituto Superior Tecnico',
          degree: 'MSc in Computer Science and Engineering',
          location: 'Lisbon, Portugal',
          startDate: 'Sep 2014',
          endDate: 'May 2019',
          details: [
            'Specialization in distributed systems and databases; thesis on fault-tolerant stream aggregation.',
          ],
        },
      ],
      projects: [
        {
          id: 'example-proj-1',
          name: 'pg-migcheck',
          link: 'https://github.com/claramendes/pg-migcheck',
          startDate: 'Jan 2024',
          endDate: 'Nov 2025',
          bullets: [
            'Authored an open-source CLI linter detecting unsafe PostgreSQL schema locks in CI, adopted by 40+ engineering teams.',
          ],
        },
      ],
      skills: {
        featured: [],
        featuredWithRating: [],
        technical: ['Go', 'TypeScript', 'PostgreSQL', 'Kafka', 'Docker', 'Linux', 'gRPC', 'Terraform'],
        soft: ['Technical RFCs', 'Incident Response', 'Mentoring', 'Cross-team Collaboration'],
      },
      languages: [
        { id: 'example-lang-1', name: 'Portuguese', proficiency: 'Native' },
        { id: 'example-lang-2', name: 'English', proficiency: 'C2 Proficient' },
      ],
      customSections: [],
    },
    settings: {
      ...defaultSettings,
      documentSize: 'A4',
      fontFamily: 'Helvetica',
      themeColor: '#2c1f19',
      sectionOrder: [
        'workExperience',
        'projects',
        'skills',
        'education',
        'languages',
        'customSections',
      ],
      visibleSections: {
        workExperience: true,
        education: true,
        projects: true,
        skills: true,
        languages: true,
        customSections: false,
      },
      bulletVisibility: {
        workExperience: true,
        education: true,
        projects: true,
        customSections: true,
      },
      sectionTitles: {
        ...defaultSettings.sectionTitles,
      },
      descriptionMode: {
        ...defaultSettings.descriptionMode,
      },
    },
  }
}
