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
    body: 'Lead engineer on the African Trade Observatory. I built the data pipelines behind the public observatory, turning customs submissions into reliable trade indicators.',
    href: links.ato,
    hrefLabel: 'Open the observatory',
    tools: ['Python', 'Polars', 'Dagster', 'SQL Server'],
  },
  {
    id: 'alfie',
    kicker: 'Full-stack product work',
    title: 'Alfie',
    body: 'I built full-stack features, security, and deployment workflows for Alfie, an AI guest host on WhatsApp for weddings and events. My work includes secure sign-in and encryption of PII data.',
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
    kicker: 'African Trade Observatory',
    title: 'Quality-report work',
    body: 'I created an HTML quality-report prototype and helped maintain the report, which compares transactions with reference data.',
    tools: ['React', 'GitHub Actions'],
  },
]

export const earlierWork: WorkItem[] = [
  {
    id: 'vacancies',
    kicker: 'Master’s work project',
    title: 'Online job vacancies',
    body: 'I collected data from nine online job platforms and built a Tableau analysis of the Portuguese job market in partnership with IEFP.',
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

export type HighlightFigure = 'indicators' | 'quality' | 'loads' | 'rates' | 'history'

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
      'I designed and built the observatory’s indicator pipelines, moving from country-specific notebooks to automated Dagster pipelines. I improved their performance and reliability for large datasets.',
      'I am the primary author and current maintainer of the indicator code. The pipelines turn harmonized trade data into published indicators, including tax revenue, transportation costs, and border crossing times.',
      'I improved efficiency by reusing data across indicators and limiting how much historical data each new file reprocesses.',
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
      'I checked and corrected customs records to catch missing, unexpected, and inconsistent data before publication.',
      'The checks cover data structure, unusual values, and consistency across fields and over time. Critical problems stop processing, while less severe issues are flagged for review.',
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
      'I harmonized customs data and built warehouse loads that deliver consistent tables and indicators to SQL Server.',
      'I also improved loading by writing data to the warehouse in batches.',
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
      'I built a daily pipeline that collects commercial exchange rates, checks them against recent history, and loads them into SQL Server.',
      'The pipeline flags unusual changes and handles isolated outliers before updating the warehouse.',
    ],
    tools: ['Python', 'Polars', 'SQL Server'],
    figure: 'rates',
  },
  {
    id: 'history',
    name: 'Historical reference tables',
    summary: 'Track how reference data changes and recover its value on any date',
    paragraphs: [
      'I built and maintain the observatory’s historical reference pipelines, which preserve earlier versions of reference data and record every change.',
      'This lets analyses use the classifications that applied at the time, even as reference data evolves.',
    ],
    tools: ['Python', 'Polars', 'Dagster', 'SQL Server'],
    figure: 'history',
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
      'I built features and infrastructure for Alfie, an AI guest host on WhatsApp for weddings and events, using FastAPI, PostgreSQL, React, TypeScript, and Supabase.',
    ],
    bullets: [
      'Built secure sign-in, multi-factor authentication, and team management for event planners.',
      'Strengthened the product’s security through encryption of PII data, access control, and secrets management.',
      'Strengthened CI with coverage gates and additional checks, and built staging and production deployment and rollback workflows.',
      'Worked on the virtual machines and hosting that run the product.',
    ],
    start: 2026 + (10 + 18 / 30) / 12,
    end: 2026 + (11 + 25 / 31) / 12,
  },
  {
    id: 'itc',
    when: 'February 2022 — present',
    title: 'Economics & Data Engineer Consultant',
    place: 'International Trade Centre · Contractor',
    paragraphs: [
      'Lead engineer on the African Trade Observatory (ATO). Main architecture owner and developer for the platform.',
      'Data Engineer at the African Trade Observatory (ITC), designing and operating high‑performance Dagster asset pipelines over highly granular customs data, processed primarily with Polars and loaded to Microsoft SQL Server.',
    ],
    bullets: [
      'Built the pipelines that turn customs data into published trade indicators, including transportation costs, tax revenues, and border crossing times.',
      'Built comprehensive data quality checks that catch missing, unexpected, and inconsistent data before it is published.',
      'Created the ATO CI/CD on GitHub Actions, with containerized deployments on AWS ECS and CloudWatch logging.',
      'Improved pipeline performance and reliability by sharing data across indicators and handling large datasets more efficiently.',
      'Led sessions with Portuguese-speaking partners to align definitions and delivery, including translation work.',
    ],
    start: 2022 + 1 / 12,
    end: 2026 + (11 + 25 / 31) / 12,
  },
  {
    id: 'fellow',
    when: 'October 2020 — December 2021',
    title: 'Data Science Fellow',
    place: 'NOVA SBE Data, Operations & Technology Knowledge Center',
    paragraphs: [
      'I built an exploratory data analysis project for the centre, covering data curation, visualization, and modeling. I packaged it as an installable library and shared it through GitHub to support the centre’s projects.',
    ],
    start: 2020 + 9 / 12,
    end: 2022,
  },
  {
    id: 'inner-choice',
    when: 'October 2020 — June 2021',
    title: 'Freelance Data Analyst',
    place: 'INNER CHOICE',
    paragraphs: [
      'I analysed and visualised survey data with Python and Plotly to support INNER CHOICE’s human development and wellbeing programmes.',
    ],
    bullets: [
      'Prepared and analysed survey data for an intervention with several companies, and created Plotly visualizations of the results.',
      'Analysed survey data to help coordinate a performance psychology intervention for Olympic athletes and staff ahead of the Tokyo 2021 Games.',
    ],
    start: 2020 + 9 / 12,
    end: 2021 + 6 / 12,
  },
  {
    id: 'masters',
    when: 'September 2020 — January 2022',
    title: 'Master’s in Finance',
    place: 'Nova SBE · Major in Business Analytics',
    paragraphs: [
      'I built an analysis of the Portuguese job market from data collected across nine online job platforms. I combined the vacancies with official occupation and skills data, stored the results in MongoDB, and created Tableau visualizations covering skills, sectors, jobs, and locations. The project received a grade of 18/20.',
      'Relevant coursework included Machine Learning, Data Curation, Data Visualization, and Web and Cloud Computing.',
    ],
    start: 2020 + 8 / 12,
    end: 2022 + 1 / 12,
  },
  {
    id: 'bachelors',
    when: 'September 2017 — June 2020',
    title: 'Bachelor’s in Economics',
    place: 'Nova SBE',
    paragraphs: [
      'I studied economics at Nova SBE, building a foundation in econometrics, modeling, and optimization that informs my work with economic and trade data.',
      'Relevant coursework included Econometrics, Modeling & Optimization, Development Economics, and Introduction to Programming.',
    ],
    start: 2017 + 8 / 12,
    end: 2020 + 6 / 12,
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
