import { parseDate } from './parseDate'

/** The dates of 'Sep 2022 - Present', '2020 - 2022' or a lone '2022'. Only an ongoing one has no end date. */
export function parseDateRange(text: string): { startDate: string; endDate: string } {
  const [start, end = start] = text.split('-').map((part) => {
    return part.trim()
  })
  return { startDate: parseDate(start), endDate: end === 'Present' ? '' : parseDate(end) }
}
