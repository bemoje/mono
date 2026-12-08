import type { SearchOptions } from './SearchOptions'

/** A list option that is not given comes as an empty list: left out, as any option that is not given. */
export function withoutEmptyLists(o: SearchOptions): SearchOptions {
  return Object.fromEntries(Object.entries(o).filter(([, value]) => !Array.isArray(value) || value.length))
}
