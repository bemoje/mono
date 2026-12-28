/** Whether the value can be iterated: a string too. */
export function isIterable(value: unknown): value is Iterable<unknown> {
  return value !== null && value !== undefined && Symbol.iterator in new Object(value)
}
