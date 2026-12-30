/**
 * As 'Jan 2024 - Present' for a range without an end. Without a start it is the end alone, or nothing, and a range of
 * one date is that date.
 */
export function formatDateRange(start: string | undefined, end: string | undefined): string {
  if (!start || start === end) {
    return end ? formatDate(end) : ''
  }
  return `${formatDate(start)} - ${end ? formatDate(end) : 'Present'}`
}

function formatDate(d: string): string {
  // a date that is only a year has no month to show
  if (/^\d{4}$/.test(d)) {
    return d
  }
  const date = new Date(d.length <= 7 ? `${d}-01` : d)
  return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
}
