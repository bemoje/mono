// A hump, an acronym before a word, an underscore between
const SHAPES = /[a-z][A-Z]|[A-Z]{2}[a-z]{2}|[A-Za-z\d]_[A-Za-z\d]/

/** Whether a word is written as only a name of code is. */
export function isShapedLikeName(word: string): boolean {
  return SHAPES.test(word)
}
