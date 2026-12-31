const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const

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

// A date of the resume has no time zone, so no moment in time is made of it
function formatDate(d: string): string {
  const [, year, month] = /^(\d{4})-(\d{2})/.exec(d) ?? []
  const monthName = MONTH_NAMES[Number(month) - 1]
  return monthName ? `${monthName} ${year}` : d
}
