/** The values that a mapper of `flatMap` gives: a string is one value, as natively, any other iterable is several. */
export function groupOf<T>(given: Iterable<T>): Iterable<T> {
  // The cast holds: a string is an Iterable<string>, so T is string
  return typeof given === 'string' ? [given as T] : given
}
