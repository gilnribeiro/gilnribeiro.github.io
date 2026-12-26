export const links = {
  ato: 'https://ato.africa/en',
  alfie: 'https://www.textalfie.com',
  linkedin: 'https://www.linkedin.com/in/gilnribeiro/',
  github: 'https://github.com/gilnribeiro',
  workProject: 'https://github.com/gilnribeiro/Work-Project',
  adClicks: 'https://github.com/gilnribeiro/ML-Ad-Clicks-Project',
  finance: 'https://github.com/gilnribeiro/Data-Analytics-for-Finance',
} as const

export const navItems = [
  { href: '#about', label: 'About' },
  { href: '#career', label: 'Career' },
  { href: '#work', label: 'Work' },
  { href: '#platforms', label: 'Platforms' },
  { href: '#pipelines', label: 'Pipelines' },
  { href: '#notes', label: 'Notes' },
  { href: '#interests', label: 'Interests' },
  { href: '#contact', label: 'Contact' },
] as const

export const platforms = [
  { name: 'Python', note: 'Pipelines, transforms, and services', logo: '/logos/python.svg', logoKind: 'mark' },
  { name: 'Polars', note: 'Warehouse and exchange-rate transforms', logo: '/logos/polars.svg', logoKind: 'mark' },
  { name: 'SQL Server', note: 'Loads for observatory data work' },
  { name: 'Dagster', note: 'Orchestrated processing jobs', logo: '/logos/dagster.svg', logoKind: 'official' },
  { name: 'AWS', note: 'Cloud runs around the data platform' },
  { name: 'Docker', note: 'Packaged jobs and services', logo: '/logos/docker.svg', logoKind: 'mark' },
  { name: 'GitHub Actions', note: 'Checks, builds, and delivery', logo: '/logos/githubactions.svg', logoKind: 'mark' },
] as const

export type WorkItem = {
  id: string
  kicker: string
  title: string
  body: string
  href?: string
  hrefLabel?: string
  tools: string[]
}

export const recentWork: WorkItem[] = [
  {
    id: 'ato-monitor',
    kicker: 'African Trade Observatory',
    title: 'Monitor backend',
    body: 'I am the main engineer behind the ATO monitor backend. The work covers part of the backend that feeds the public observatory: customs submissions are checked, harmonized, and turned into the indicators the monitor uses.',
    href: links.ato,
    hrefLabel: 'Open the observatory',
    tools: ['Python', 'Polars', 'Dagster', 'SQL Server'],
  },
  {
    id: 'alfie',
    kicker: 'Recent product engineering',
    title: 'Alfie',
    body: 'Alfie is an AI guest host on WhatsApp for weddings and events. Contribution work since 19 November 2026 includes sign-in flows and delivery.',
    href: links.alfie,
    hrefLabel: 'Open Alfie',
    tools: ['FastAPI', 'PostgreSQL', 'React', 'TypeScript'],
  },
  {
    id: 'exchange-rates',
    kicker: 'African Trade Observatory',
    title: 'Exchange-rate pipeline',
    body: 'A daily pipeline that collects commercial exchange-rate quotes, reconciles them with recent warehouse history, and loads Microsoft SQL Server.',
    tools: ['Python', 'Polars', 'SQL Server'],
  },
  {
    id: 'border-monitoring',
    kicker: 'African Trade Observatory',
    title: 'Border-monitoring datasets',
    body: 'Dataset pipelines that combine satellite activity metrics, open weather, and aggregated customs indicators for border monitoring.',
    tools: ['Python', 'Dagster', 'Polars'],
  },
  {
    id: 'quality-report',
    kicker: 'Shared project',
    title: 'Quality-report work',
    body: 'An early HTML quality-report prototype, later maintained as a shared report with a transaction versus reference-table view.',
    tools: ['React', 'GitHub Actions'],
  },
]

export const earlierWork: WorkItem[] = [
  {
    id: 'vacancies',
    kicker: 'Master’s work project',
    title: 'Online job vacancies',
    body: 'Aggregation of online job vacancies from Portuguese platforms, read by jobs, locations, sectors, and skills, in a partnership with IEFP.',
    href: links.workProject,
    hrefLabel: 'View the repository',
    tools: ['Python'],
  },
  {
    id: 'ad-clicks',
    kicker: 'Course project',
    title: 'Ad-clicks project',
    body: 'A machine-learning project that used a ten-day advertising dataset to predict whether a person would click an ad.',
    href: links.adClicks,
    hrefLabel: 'View the repository',
    tools: ['Python'],
  },
  {
    id: 'finance',
    kicker: 'Course project',
    title: 'Finance portfolio analysis',
    body: 'A Data Analytics for Finance project that evaluated a quantitative investment strategy with standard performance measures.',
    href: links.finance,
    hrefLabel: 'View the repository',
    tools: ['Python'],
  },
]

export type PipelineId = 'observatory' | 'rates'

export type PipelineStage = {
  id: string
  name: string
  summary: string
  detail: string
}

export type Pipeline = {
  id: PipelineId
  name: string
  intro: string
  stages: PipelineStage[]
}

export const pipelines: Pipeline[] = [
  {
    id: 'observatory',
    name: 'Observatory backend',
    intro: 'National customs files become harmonized trade data and indicators for the monitor.',
    stages: [
      {
        id: 'extract',
        name: 'Extract',
        summary: 'Bring submissions in',
        detail: 'Country customs files are taken in so later stages can check and reshape them.',
      },
      {
        id: 'quality',
        name: 'Quality',
        summary: 'Check the records',
        detail: 'Incoming records are checked before they move on.',
      },
      {
        id: 'correct',
        name: 'Correct',
        summary: 'Repair what can be repaired',
        detail: 'Where a correction is defined, the pipeline applies it so the later tables are comparable.',
      },
      {
        id: 'harmonize',
        name: 'Harmonize',
        summary: 'Make the records comparable',
        detail: 'Transactions and reference tables are brought onto a common footing for later loads and indicators.',
      },
      {
        id: 'load',
        name: 'Load',
        summary: 'Write the warehouse',
        detail: 'Harmonized results are loaded to Microsoft SQL Server.',
      },
      {
        id: 'indicators',
        name: 'Indicators',
        summary: 'Feed the monitor',
        detail: 'Analytical indicators are generated from the loaded data for the public monitor.',
      },
    ],
  },
  {
    id: 'rates',
    name: 'Exchange rates',
    intro: 'A daily path that updates a warehouse of exchange rates.',
    stages: [
      {
        id: 'collect',
        name: 'Collect',
        summary: 'Download the day’s quotes',
        detail: 'Commercial exchange-rate quotes are downloaded for the dates the warehouse still needs.',
      },
      {
        id: 'reconcile',
        name: 'Reconcile',
        summary: 'Compare with recent history',
        detail: 'New quotes are set beside recent warehouse history so a rate can be chosen for each currency.',
      },
      {
        id: 'check',
        name: 'Check',
        summary: 'Handle isolated spikes',
        detail: 'Large day-to-day moves are flagged, and isolated outliers can be interpolated before the write.',
      },
      {
        id: 'store',
        name: 'Store',
        summary: 'Load SQL Server',
        detail: 'The day’s rates replace the affected warehouse rows, with logs for the run.',
      },
    ],
  },
]

export type TimelineId = 'alfie' | 'itc' | 'fellow' | 'inner-choice' | 'masters' | 'bachelors'

export type TimelineItem = {
  id: TimelineId
  when: string
  title: string
  place: string
  detail: string
  start: number
  end: number
}

export const timelineStartYear = 2017
export const timelineEndYear = 2026

export const timeline: TimelineItem[] = [
  {
    id: 'alfie',
    when: 'From 19 November 2026',
    title: 'Alfie',
    place: 'Contribution work',
    detail: 'Product engineering on Alfie, starting with the first commit on 19 November 2026.',
    start: 2026 + (10 + 18 / 30) / 12,
    end: 2026 + (11 + 25 / 31) / 12,
  },
  {
    id: 'itc',
    when: 'February 2022 — present',
    title: 'Economics & Data Engineer Consultant',
    place: 'International Trade Centre · Contractor',
    detail: 'Data engineering for the African Trade Observatory, including Dagster pipelines, Polars, and Microsoft SQL Server.',
    start: 2022 + 1 / 12,
    end: 2026 + (11 + 25 / 31) / 12,
  },
  {
    id: 'fellow',
    when: 'October 2020 — December 2021',
    title: 'Data Science Fellow',
    place: 'NOVA SBE Data, Operations & Technology Knowledge Center',
    detail: 'Data science fellowship after the bachelor’s.',
    start: 2020 + 9 / 12,
    end: 2022,
  },
  {
    id: 'inner-choice',
    when: 'October 2020 — June 2021',
    title: 'Freelance Data Analyst',
    place: 'INNER CHOICE',
    detail: 'Freelance analysis alongside the fellowship.',
    start: 2020 + 9 / 12,
    end: 2021 + 6 / 12,
  },
  {
    id: 'masters',
    when: '2020 — 2022',
    title: 'Master’s in Finance',
    place: 'Nova SBE · Major in Business Analytics',
    detail: 'Graduate study in finance, with a major in business analytics.',
    start: 2020,
    end: 2023,
  },
  {
    id: 'bachelors',
    when: '2017 — 2020',
    title: 'Bachelor’s in Economics',
    place: 'Nova SBE',
    detail: 'Undergraduate study in economics.',
    start: 2017,
    end: 2021,
  },
]

export const interests = [
  { id: 'ocean', title: 'Ocean and surfing' },
  { id: 'outdoor', title: 'Outdoor activities' },
  { id: 'climbing', title: 'Climbing' },
  { id: 'travel', title: 'Travelling' },
] as const
