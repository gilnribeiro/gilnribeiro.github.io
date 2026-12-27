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
  { name: 'SQL Server', note: 'Loads for observatory data work', logo: '/logos/sqlserver.svg', logoKind: 'official' },
  { name: 'Dagster', note: 'Orchestrated processing jobs', logo: '/logos/dagster.svg', logoKind: 'official' },
  { name: 'AWS', note: 'Cloud runs for African Trade Observatory data work' },
  { name: 'Supabase', note: 'Alfie sign-in and data access', logo: '/logos/supabase.svg', logoKind: 'official' },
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
    kicker: 'Full-stack product work',
    title: 'Alfie',
    body: 'Alfie is an AI guest host on WhatsApp for weddings and events. Full-stack product work since 19 November 2026 includes encryption, virtual machines, cybersecurity, sign-in flows, and delivery.',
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

export type HighlightFigure = 'indicators' | 'quality' | 'loads' | 'rates'

export type WorkHighlight = {
  id: HighlightFigure
  name: string
  summary: string
  paragraphs: string[]
  tools?: string[]
  figure: HighlightFigure
  sourceHref?: string
  sourceLabel?: string
}

export const rateFlow = [
  { id: 'collect', name: 'Collect', summary: 'Download the day’s quotes' },
  { id: 'reconcile', name: 'Reconcile', summary: 'Compare with recent history' },
  { id: 'check', name: 'Check', summary: 'Handle isolated spikes' },
  { id: 'store', name: 'Store', summary: 'Load SQL Server' },
] as const

export const workHighlights: WorkHighlight[] = [
  {
    id: 'indicators',
    name: 'Indicator generation',
    summary: 'Turn harmonized trade data into published indicators',
    paragraphs: [
      'Harmonized trade data is turned into published indicators for the African Trade Observatory. I am the primary author and current maintainer of the current indicator code.',
      'I set indicator calculation up first as country notebooks, then as pipeline modules, then as Dagster assets with explicit dependencies. The documented path is orchestrated as assets and jobs.',
      'I later replaced repeated per-indicator loads with one shared indicator input, and capped how far back a new file can pull months. I limited concurrent memory-heavy indicator steps after out-of-memory failures, and added adaptive chunking for large aggregations. I later worked on batched warehouse loads for indicator and table writes.',
      'Indicators are generated from harmonized transaction data. A shared monthly load can reload the affected months, then indicator results are written to the warehouse. Trader Type is generated first. Tax Revenue, Border Crossing Time, Seasonality, and Rate of Utilization of Preferences wait on it. If Trader Type fails or is skipped, those dependent indicators skip. Mode of Transportation and Transportation Cost can run from the shared load without waiting on Trader Type.',
      'Tariff Measures and Preferential Margin use tariff reference snapshots, not the harmonized transaction path. The TradeMap family shares one preprocess step, then branches into its leaf indicators.',
      'Trader Type classifies commercial traders by age and size. Age uses first appearance: New, Young with 1-3 years of history, and Established with 4 or more years. Size uses trade-value quartiles: Very Small, Small, Large, and Very Large.',
      'A published year-completeness example: if data extends through 31 December 2024, 2024 classifications use 2024 data. If data only extends through November 2024, 2024 classifications use 2023 data.',
    ],
    tools: ['Python', 'Polars', 'Dagster', 'SQL Server', 'AWS'],
    figure: 'indicators',
    sourceHref: 'https://african-trade-observatory-itc.github.io/ATO/indicators.html',
    sourceLabel: 'Public ATO indicators overview',
  },
  {
    id: 'quality',
    name: 'Checking and correcting customs records',
    summary: 'Check incoming records and repair correctable findings',
    paragraphs: [
      'Incoming records are checked, and correctable findings can be repaired before later tables are built. I worked on checking and correcting records. Quality authorship is shared.',
      'The public data-quality page groups the checks as structural conformance, absolute anomalies, cross-field validations, and temporal validations.',
      'Published severity outcomes: Critical halts processing. Error must be corrected before indicators. Warning proceeds but is flagged. Info documents edge cases.',
      'The published correction flow is quality findings, correction rules, dependent-field updates, and an audit of what changed.',
    ],
    tools: ['Python', 'Polars', 'Dagster'],
    figure: 'quality',
    sourceHref: 'https://african-trade-observatory-itc.github.io/ATO/detailed_overview/data_quality.html',
    sourceLabel: 'Public ATO data quality overview',
  },
  {
    id: 'loads',
    name: 'Harmonized warehouse loads',
    summary: 'Write comparable tables and indicators to SQL Server',
    paragraphs: [
      'Country-specific corrected files become comparable tables, then those results and indicators are written to SQL Server.',
      'I worked on harmonization and warehouse loads, including batched SQL writes. That work is shared, and I did not design those stages alone.',
      'The public loading overview says an indicator reload can replace the relevant published slice.',
    ],
    tools: ['Python', 'Polars', 'SQL Server', 'AWS'],
    figure: 'loads',
    sourceHref: 'https://african-trade-observatory-itc.github.io/ATO/detailed_overview/loading_exports.html',
    sourceLabel: 'Public ATO loading overview',
  },
  {
    id: 'rates',
    name: 'Exchange-rate warehouse updates',
    summary: 'Collect quotes, check them, and load SQL Server',
    paragraphs: [
      'A daily path collects commercial quotes, sets them beside recent warehouse history, handles isolated spikes, and loads SQL Server.',
      'Commercial exchange-rate quotes are downloaded for the dates the warehouse still needs. New quotes are set beside recent warehouse history so a rate can be chosen for each currency.',
      'Large day-to-day moves are flagged, and isolated outliers can be interpolated before the write. The day’s rates replace the affected warehouse rows, with logs for the run.',
    ],
    tools: ['Python', 'Polars', 'SQL Server'],
    figure: 'rates',
  },
]

export type TimelineId = 'alfie' | 'itc' | 'fellow' | 'inner-choice' | 'masters' | 'bachelors'

export type TimelineItem = {
  id: TimelineId
  when: string
  title: string
  place: string
  paragraphs: string[]
  bullets?: string[]
  note?: string
  cicd?: string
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
    place: 'Full-stack product work',
    paragraphs: [
      'Full-stack product work on Alfie, an AI guest host on WhatsApp for weddings and events, from 19 November 2026 through 23 December 2026.',
      'The work uses FastAPI, PostgreSQL, React, TypeScript, and Supabase.',
      'Encryption work includes guest-data protection. Guest-data encryption is unfinished.',
      'Host work covers virtual machines around running the product. Cybersecurity work includes sign-in protection, access control, and safer deploys.',
    ],
    bullets: [
      'Planner sign-in and email one-time codes',
      'Optional planner MFA',
      'Team invite and removal flows',
      'Upload locking',
      'Later CI checks',
      'Staging and production delivery',
      'Deploy safeguards',
      'Secrets loading',
      'Guest-data encryption work, still unfinished',
      'Virtual machines and host work',
      'Sign-in protection, access control, and safer deploys',
    ],
    note: 'Public career listings do not describe this work.',
    cicd: 'I did not create Alfie’s first CI workflow. After joining, I extended CI with coverage gates and extra checks, and I added staging continuous delivery and production deploy and rollback workflows.',
    start: 2026 + (10 + 18 / 30) / 12,
    end: 2026 + (11 + 25 / 31) / 12,
  },
  {
    id: 'itc',
    when: 'February 2022 — present',
    title: 'Economics & Data Engineer Consultant',
    place: 'International Trade Centre · Consultant',
    paragraphs: [
      'Consultant at the International Trade Centre as Economics & Data Engineer Consultant, from February 2022 to the present.',
      'Economist and data engineer at the African Trade Observatory. Data engineering was the main work, and being an economist mattered in that project.',
      'I automated observatory data work with Python, Dagster, and AWS.',
      'I am the primary author and current maintainer of the observatory indicator and pipeline code.',
      'I am the main engineer behind the ATO monitor backend. That work covers part of the backend that feeds the public observatory.',
    ],
    cicd: 'The ATO backend uses GitHub Actions. Colleagues built much of the CI and deploy foundation. I later worked on some of those workflows, including a development deploy-and-test workflow, documentation publishing, and CI smoke assessment.',
    start: 2022 + 1 / 12,
    end: 2026 + (11 + 25 / 31) / 12,
  },
  {
    id: 'fellow',
    when: 'October 2020 — December 2021',
    title: 'Data Science Fellow',
    place: 'NOVA SBE Data, Operations & Technology Knowledge Center',
    paragraphs: [
      'An exploratory data analysis project for DSKC: visualizations, data curation, and modeling, shared as a GitHub repository and an installable library.',
    ],
    note: 'This is the public description available for the fellowship.',
    start: 2020 + 9 / 12,
    end: 2022,
  },
  {
    id: 'inner-choice',
    when: 'October 2020 — June 2021',
    title: 'Freelance Data Analyst',
    place: 'INNER CHOICE',
    paragraphs: [
      'Freelance data analysis at INNER CHOICE, from October 2020 to June 2021.',
    ],
    bullets: [
      'Survey analysis and visualization for a centre intervention with several companies, using Python for data curation and Plotly for visualizations.',
      'Survey analysis for a performance psychology intervention on Olympic athletes and staff for the Tokyo 2021 Games.',
    ],
    note: 'That is the public detail available for this role.',
    start: 2020 + 9 / 12,
    end: 2021 + 6 / 12,
  },
  {
    id: 'masters',
    when: '2020 — 2022',
    title: 'Master’s in Finance',
    place: 'Nova SBE · Major in Business Analytics',
    paragraphs: [
      'Graduate study in finance at Nova SBE, with a major in business analytics, from 2020 to 2022.',
      'The master’s work project aggregated online job vacancies and read them by jobs, locations, sectors, and skills. It is listed with the earlier projects.',
    ],
    start: 2020,
    end: 2023,
  },
  {
    id: 'bachelors',
    when: '2017 — 2020',
    title: 'Bachelor’s in Economics',
    place: 'Nova SBE',
    paragraphs: [
      'Undergraduate study in economics at Nova SBE, from 2017 to 2020.',
      'Coursework includes Econometrics, Modeling & Optimization, Development Economics, and Introduction to Programming.',
    ],
    start: 2017,
    end: 2021,
  },
]

export const certificates = [
  {
    id: 'github-actions',
    name: 'Practical GitHub Actions',
    issuer: 'LinkedIn Learning',
    date: '3 November 2025',
    href: 'https://www.linkedin.com/learning/certificates/d815050933a218a81c00f1510bb20ab289a1cac25eb2e7af8b6dc59041cdd34a',
  },
  {
    id: 'dagster-essentials',
    name: 'Dagster Essentials',
    issuer: 'Dagster University',
    date: '2 September 2024',
    href: 'https://courses.dagster.io/certificates/h5mmxaznaw',
  },
  {
    id: 'supervised-ml',
    name: 'Supervised Machine Learning: Regression and Classification',
    issuer: 'DeepLearning.AI',
    date: '20 May 2023',
    href: 'https://www.coursera.org/verify/8XR57WM895G8',
  },
  {
    id: 'python-analysis',
    name: 'Data Analysis Using Python',
    issuer: 'IBM',
    date: '24 April 2020',
    href: 'https://www.credly.com/badges/ec963944-29ac-4b3f-b0ec-44ce58970ec6',
  },
] as const

export const interests = [
  { id: 'ocean', title: 'Ocean and surfing' },
  { id: 'outdoor', title: 'Outdoor activities' },
  { id: 'climbing', title: 'Climbing' },
  { id: 'travel', title: 'Travelling' },
] as const
