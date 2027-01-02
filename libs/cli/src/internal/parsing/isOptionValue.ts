import { isOptionLike } from './isOptionLike'

/** Whether the word after an option that takes a value is one: there is a word, and it does not read as an option */
export function isOptionValue(item: string | undefined): item is string {
  return item !== undefined && !isOptionLike(item)
}
