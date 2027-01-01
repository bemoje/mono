/** Throws, naming the flag, for a number of an option that is not whole. */
export function assertWhole(flag: string, value: number | undefined): void {
  if (value !== undefined && !Number.isInteger(value)) {
    throw new Error(`${flag} takes a whole number: Got \`${value}\`.`)
  }
}
