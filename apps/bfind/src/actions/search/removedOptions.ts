import { writtenWordsOf } from '@bemoje/cli-config/writtenWordsOf'

const RELATIVE_IS_DEFAULT = 'paths are relative to the current working directory, which is searched, by default.'

// The words of options that there are no longer, each with what to do about it
const REMOVED_OPTIONS: ReadonlyMap<string, string> = new Map([
  ['-R', `Remove -R: ${RELATIVE_IS_DEFAULT}`],
  ['--relative', `Remove --relative: ${RELATIVE_IS_DEFAULT}`],
  ['--no-relative', 'Remove --no-relative: -a shows full paths, and -c searches another directory.'],
  ['-A', 'Write -a for -A.'],
  ['-I', 'Write --no-interactive for -I.'],
  ['-N', 'Write --no-line-numbers for -N.'],
  // A flag with a value after = is read as flags given together
  [
    '-=',
    'A flag takes no value. -a is --absolute now: --open, --pipe and --clip [paths|command] are the actions.',
  ],
  ['--action', 'Write --open, --pipe or --clip [paths|command] for --action.'],
])

// What was given to -a, which is --absolute now, with what does it now
const REMOVED_ACTIONS: ReadonlyMap<string, string> = new Map([
  ['copyPaths', '--clip paths'],
  ['copyCommand', '--clip command'],
  ['openInEditor', '--open code, or your editor'],
  ['openWithDefaultApp', '--open'],
  ['savePreset', '--save-preset <name> on the command line'],
  ['print', '--pipe'],
])

// One of them is also a likely word to search for, typed after -a
const ONLY_ACTIONS: ReadonlySet<string> = new Set(
  [...REMOVED_ACTIONS.keys()].filter((action) => {
    return action !== 'print'
  })
)

// What a preset was typed with before its name
const PRESET_MARK = '+'

/** What to write in place of a word of a preset that is gone. Nothing for any other word. */
export function hintForRemoved(word: string): string | undefined {
  if (word.startsWith(PRESET_MARK) && word.length > 1) {
    return `Write -p ${word.slice(1)} for ${word}.`
  }
  const action = REMOVED_ACTIONS.get(word)
  return action ? `-a is --absolute now: write ${action} for -a ${word}.` : REMOVED_OPTIONS.get(word)
}

/**
 * Whether the line of a search has a word that is gone: an option, an action given to `-a`, or one of the presets
 * typed as `+name`.
 */
export function hasRemovedWord(line: string, presetNames: readonly string[]): boolean {
  const words = writtenWordsOf(line)
  const hasRemoved = words.some((word) => {
    const [flag] = word.split('=')
    return REMOVED_OPTIONS.has(flag) || (word.startsWith(PRESET_MARK) && presetNames.includes(word.slice(1)))
  })
  return hasRemoved || hasRemovedAction(words)
}

// An action after -a, in its word or in those up to the next option
function hasRemovedAction(words: readonly string[]): boolean {
  return words.some((word, i) => {
    const [flag, ownValue = ''] = word.split('=')
    if (flag !== '-a') {
      return false
    }
    const following = words.slice(i + 1)
    const end = following.findIndex((next) => {
      return next.startsWith('-')
    })
    return [ownValue, ...following.slice(0, end === -1 ? undefined : end)].some((value) => {
      return ONLY_ACTIONS.has(value)
    })
  })
}
