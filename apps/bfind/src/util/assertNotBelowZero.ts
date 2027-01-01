/** Throws, naming the flag, for a number of an option that is below zero. */
export function assertNotBelowZero(flag: string, value: number | undefined): void {
  if (value !== undefined && value < 0) {
    throw new Error(`${flag} takes no number below zero: Got \`${value}\`.`)
  }
}
