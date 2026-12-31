/** The array methods that test elements skip a hole: this reads it, as the `undefined` it gives. */
export function isEveryElement<Element>(
  array: readonly Element[],
  isValid: (element: Element) => unknown
): boolean {
  for (const element of array) {
    if (!isValid(element)) {
      return false
    }
  }
  return true
}
