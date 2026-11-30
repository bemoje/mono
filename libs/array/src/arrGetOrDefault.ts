/**
 * Get array element at index or create it using factory function if it doesn't exist.
 */
export function arrGetOrDefault<V>(array: V[], index: number, factory: (index: number) => V): V {
  const value = array[index]
  return value !== undefined || Object.hasOwn(array, index) ? value : (array[index] = factory(index))
}
