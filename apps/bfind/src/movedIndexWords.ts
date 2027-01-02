import { RENAMED_INDEX_FLAGS } from './RENAMED_INDEX_FLAGS'
import { cutAtBars } from './util/cutAtBars'
import { globReadAsText } from './globReadAsText'

// The values of each that a `|` of before was a character of
const VALUES_OF: Readonly<Record<string, (value: string) => string>> = {
  '--include': (include) => {
    return cutAtBars(include).join('[|]')
  },
  '--ignore': globReadAsText,
}

/**
 * The words of `bfind index` of before as those of now, which index the same: each flag by its name of now, and each
 * glob in which a `|` was a character written so that it still is one.
 */
export function movedIndexWords(words: readonly string[]): string[] {
  let flag = ''
  const movedValue = (value: string) => {
    return Object.hasOwn(VALUES_OF, flag) ? VALUES_OF[flag](value) : value
  }
  return words.map((word) => {
    if (!word.startsWith('-')) {
      return movedValue(word)
    }
    const [written, ...parts] = word.split('=')
    flag = Object.hasOwn(RENAMED_INDEX_FLAGS, written) ? RENAMED_INDEX_FLAGS[written] : written
    return parts.length ? `${flag}=${movedValue(parts.join('='))}` : flag
  })
}
