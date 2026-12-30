/** As 'Jan 2024 - Present' for a range without an end. Without a start it is the end alone, or nothing. */
export function formatDateRange(start: string | undefined, end: string | undefined): string {
  if (!start) {
    return end ? formatDate(end) : ''
  }
  return `${formatDate(start)} - ${end ? formatDate(end) : 'Present'}`
}

function formatDate(d: string): string {
  const date = new Date(d.length <= 7 ? `${d}-01` : d)
  return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
}
