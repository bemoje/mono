import { RENAMED_INDEX_FLAGS } from './RENAMED_INDEX_FLAGS'
import { ignoreGlobOfBefore } from './ignoreGlobOfBefore'
import { includeGlobOfBefore } from './includeGlobOfBefore'

// this rewrites a value of each flag whose globs had another meaning before
const VALUES_OF: Readonly<Record<string, (value: string) => string>> = {
  '--include': includeGlobOfBefore,
  '--ignore': ignoreGlobOfBefore,
}

/**
 * Rewrites a command line of `bfind index` from an earlier version, so that it still indexes the same files. It renames
 * the flags, and rewrites each glob whose meaning changed.
 *
 * In that version, root directories replaced the home directory. A command line that names any gets
 * `--without-default-include`, so that the home directory is not added.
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
