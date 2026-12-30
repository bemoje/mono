/**
 * The prototypes of an object, the nearest first: prototype objects, not classes. With the option to include itself, the
 * object comes before them.
 */
export function getPrototypeChain(target: object, options?: { includeSelf?: boolean }): object[] {
  const result: object[] = options?.includeSelf ? [target] : []

  let current = Reflect.getPrototypeOf(target)
  while (current) {
    result.push(current)
    current = Reflect.getPrototypeOf(current)
  }

  return result
}
