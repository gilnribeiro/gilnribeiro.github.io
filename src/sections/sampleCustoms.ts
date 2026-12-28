export type Stage = 'source' | 'cleaning' | 'quality' | 'publication'
export type SampleKind = 'mixed' | 'critical'

export type CustomsRecord = {
  id: string
  country: string
  product: string
  value: number
}

export const stages: { id: Stage; name: string; short: string; description: string }[] = [
  { id: 'source', name: 'Customs data', short: 'Raw records', description: 'A small packet of invented customs records enters the pipeline.' },
  { id: 'cleaning', name: 'Cleaning', short: 'Standardize', description: 'Standardizes country names and product codes, and removes duplicate records.' },
  { id: 'quality', name: 'Quality checks', short: 'Validate', description: 'Checks required fields and quarantines records with negative trade values.' },
  { id: 'publication', name: 'Trade indicators', short: 'Publish', description: 'Aggregates the accepted records into published trade indicators.' },
]

const mixed: CustomsRecord[] = [
  { id: 'S-01', country: ' country a ', product: '0901.21', value: 1200 },
  { id: 'S-02', country: 'COUNTRY B', product: '1001.99', value: 800 },
  { id: 'S-01', country: ' country a ', product: '0901.21', value: 1200 },
  { id: 'S-03', country: 'country a', product: '0901.21', value: -300 },
  { id: 'S-04', country: ' country b', product: '0901.21', value: 1000 },
]

function clean(records: CustomsRecord[]): CustomsRecord[] {
  const seen = new Set<string>()
  return records.flatMap((record) => {
    if (seen.has(record.id)) {
      return []
    }
    seen.add(record.id)
    const country = record.country.trim().toLowerCase()
    return [{
      ...record,
      country: country.replace(/\b[a-z]/g, (letter) => letter.toUpperCase()),
      product: record.product.replace(/\./g, ''),
    }]
  })
}

export function processSample(kind: SampleKind) {
  let source: CustomsRecord[]
  switch (kind) {
    case 'mixed':
      source = mixed
      break
    case 'critical':
      source = [
        { id: 'C-01', country: ' country a ', product: '0901.21', value: 600 },
        { id: 'C-02', country: '', product: '1001.99', value: 450 },
      ]
      break
    default: {
      const exhaustive: never = kind
      throw new Error(`Unknown sample: ${String(exhaustive)}`)
    }
  }
  const cleaned = clean(source)
  const missingCountry = cleaned.filter((record) => !record.country)
  const halted = missingCountry.length > 0
  const quarantined = cleaned.filter((record) => record.value < 0 || !record.country)
  const accepted = halted ? [] : cleaned.filter((record) => record.value >= 0)
  const total = accepted.reduce((sum, record) => sum + record.value, 0)
  const byCountry = [...new Set(accepted.map((record) => record.country))].map((country) => ({
    country,
    value: accepted.filter((record) => record.country === country).reduce((sum, record) => sum + record.value, 0),
  }))
  return {
    source,
    cleaned,
    accepted,
    quarantined,
    halted,
    total,
    average: accepted.length ? total / accepted.length : 0,
    byCountry,
  }
}

export function recordsAt(data: ReturnType<typeof processSample>, stage: Stage): CustomsRecord[] {
  switch (stage) {
    case 'source':
      return data.source
    case 'cleaning':
      return data.cleaned
    case 'quality':
    case 'publication':
      return data.accepted
    default: {
      const exhaustive: never = stage
      return exhaustive
    }
  }
}
