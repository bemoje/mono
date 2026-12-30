const MINUTES_OF_A_DAY = 1440

/** What the age gate of the package manager keeps out of a list of newer versions, as a sentence. */
export function describeAgeGate(ageGateMinutes: number): string {
  const duration =
    ageGateMinutes % MINUTES_OF_A_DAY === 0
      ? `${ageGateMinutes / MINUTES_OF_A_DAY} days`
      : `${ageGateMinutes} minutes`
  return `No version younger than ${duration} is listed: the package manager installs none.`
}
