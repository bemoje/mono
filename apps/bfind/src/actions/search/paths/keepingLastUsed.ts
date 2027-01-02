/**
 * Gives a function that makes the value of a key once, and keeps it while the key is among the `capacity` used last.
 */
export function keepingLastUsed<T>(capacity: number): (key: string, make: () => T) => T {
  const values = new Map<string, T>()
  return (key, make) => {
    const value = values.get(key) ?? make()
    // the one used last is the last of the map
    values.delete(key)
    values.set(key, value)
    if (values.size > capacity) {
      values.delete(values.keys().next().value!)
    }
    return value
  }
}
