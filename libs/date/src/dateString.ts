import { format } from 'date-fns'
import { parseISO } from 'date-fns'

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/

/**
 * Returns the local date formatted as: yyyy-MM-dd. A string without a time is that day.
 *
 * @throws RangeError for an invalid date, such as an empty string.
 */
export function dateString(date: Date | number | string = new Date()): string {
  return format(toDate(date), 'yyyy-MM-dd')
}

function toDate(date: Date | number | string) {
  // new Date() reads a date alone as UTC, a day early west of Greenwich
  return typeof date === 'string' && DATE_ONLY.test(date) ? parseISO(date) : new Date(date)
}
