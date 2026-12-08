import type { Config } from '../config'

const regDigits = /(\d.*){8}\d/
const regSplit = /[- _./\\]+/

/**
 * Splits a string to constituent words.
 * Used for both raw user search string input with multiple search terms in a single string and it is also used for
 * generating search keywords from a filepath. Each word is also normalized to lower case and max word length cutoff.
 */
export function normalizeKeys(config: Config, searchString: string, isDir: boolean): Set<string> {
  // ignore words with 9 or more digits (e.g. 123456789)
  const result = new Set<string>()
  const split = (config.caseInsensitive ? searchString.toLowerCase() : searchString)
    .split(regSplit)
    .filter((s) => !!s.trim())
  if (!isDir) {
    split[split.length - 1] = `.${split.at(-1)}`
  }
  for (const word of split) {
    if (regDigits.test(word)) {
      continue
    }
    if (word.length > 24) {
      result.add(word.slice(0, 12))
      result.add(word.slice(word.length - 1 - 12))
    } else {
      result.add(word)
    }
  }
  return result
}
