/** The local day of a time, as an ISO date: `2026-12-12`. */
export function localDayOf(at: Date): string {
  const twoDigits = (n: number) => {
    return String(n).padStart(2, '0')
  }
  return `${at.getFullYear()}-${twoDigits(at.getMonth() + 1)}-${twoDigits(at.getDate())}`
}
