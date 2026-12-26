export function assertHasLength(values: readonly number[], length: number, name: string): void {
  if (values.length !== length) {
    throw new RangeError(`Expected ${name} to have length ${length}, got ${values.length}.`)
  }
}
