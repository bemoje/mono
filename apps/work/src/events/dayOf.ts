const DATE_LENGTH = '2026-12-12'.length

/** The day of an ISO time, as an ISO date: `2026-12-12` of `2026-12-12T10:00:00.000Z`. */
export function dayOf(at: string): string {
  return at.slice(0, DATE_LENGTH)
}
