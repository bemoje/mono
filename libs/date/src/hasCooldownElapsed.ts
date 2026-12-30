/**
 * Determines if a specified cooldown period has elapsed since a given date.
 */
export function hasCooldownElapsed(startDate: Date, cooldownMs: number): boolean {
  const elapsedMs = Date.now() - startDate.getTime()
  return elapsedMs > cooldownMs
}
