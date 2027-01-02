import { RENAMED_INDEX_FLAGS } from './RENAMED_INDEX_FLAGS'
import { ignoreGlobOfBefore } from './ignoreGlobOfBefore'
import { includeGlobOfBefore } from './includeGlobOfBefore'

// What a value of each of before is now
const VALUES_OF: Readonly<Record<string, (value: string) => string>> = {
  '--include': includeGlobOfBefore,
  '--ignore': ignoreGlobOfBefore,
}

/**
 * The words of `bfind index` of before as those of now, which index the same: each flag by its name of now, and each
 * glob written so that it is of what it was. Root directories were in place of the home directory, which is so kept
 * out.
 */
export function movedIndexWords(words: readonly string[]): string[] {
  let flag = ''
  const movedValue = (value: string) => {
    return Object.hasOwn(VALUES_OF, flag) ? VALUES_OF[flag](value) : value
  }
  const moved = words.map((word) => {
    if (!word.startsWith('-')) {
      return movedValue(word)
    }
    const [written, ...parts] = word.split('=')
    flag = Object.hasOwn(RENAMED_INDEX_FLAGS, written) ? RENAMED_INDEX_FLAGS[written] : written
    return parts.length ? `${flag}=${movedValue(parts.join('='))}` : flag
  })
  const namesRootdirs = words.some((word) => {
    return word.split('=')[0] === '--rootdirs'
  })
  return namesRootdirs ? ['--without-default-include', ...moved] : moved
}
