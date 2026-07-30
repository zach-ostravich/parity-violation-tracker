export const STATUS_OPTIONS = [
  { value: 'new', label: 'New', color: 'bg-amber-100 text-amber-800' },
  { value: 'in_review', label: 'In Review', color: 'bg-blue-100 text-blue-800' },
  { value: 'disputed', label: 'Disputed with OTA', color: 'bg-purple-100 text-purple-800' },
  { value: 'resolved', label: 'Resolved', color: 'bg-emerald-100 text-emerald-800' },
]

export const OTA_OPTIONS = [
  'Expedia',
  'Booking.com',
  'Hotels.com',
  'Agoda',
  'Trivago',
  'Google Hotel Ads',
  'Priceline',
  'Orbitz',
  'Travelocity',
  'Hotwire',
  'Other',
]

export const CHANNEL_TYPES = ['OTA', 'Wholesaler', 'Metasearch', 'Opaque', 'Other']

export function statusMeta(value) {
  return STATUS_OPTIONS.find((s) => s.value === value) || STATUS_OPTIONS[0]
}

export function formatCurrency(amount, currency = 'USD') {
  if (amount === null || amount === undefined || amount === '') return '—'
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount)
}
