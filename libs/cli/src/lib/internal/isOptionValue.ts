import { isOptionLike } from './isOptionLike'

/** Whether the word after an option that takes a value is one: there is a word, and it does not read as an option */
export function isOptionValue(word: string | undefined): word is string {
  return word !== undefined && !isOptionLike(word)
}
