const DATE_RANGE_RE = /^([A-Z][a-z]{2}\s+)?\d{4}(\s*-\s*(([A-Z][a-z]{2}\s+)?\d{4}|Present))?$/

/** Whether a line is the dates of an entry: a month or a year, alone or as the start of a range. */
export function isDateRange(line: string): boolean {
  return DATE_RANGE_RE.test(line)
}
