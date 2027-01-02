import { isOptionLike } from './isOptionLike'

/** Whether the item after an option can be its value: there is an item, and it does not look like an option. */
export function isOptionValue(item: string | undefined): item is string {
  return item !== undefined && !isOptionLike(item)
}
