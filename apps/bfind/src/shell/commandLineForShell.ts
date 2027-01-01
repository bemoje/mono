import type { Shell } from './Shell'
import { isWindows } from '@bemoje/os/isWindows'
import { quoteForShell } from './quoteForShell'
import { termForGitBash } from '../actions/search/content/contentTerms'

// An option with its value in the word itself
const OWN_VALUE = /^(--[a-z]+(?:-[a-z]+)*)=(.*)$/s

const REGEX_OPTIONS: ReadonlySet<string> = new Set(['--content-regex', '--regex'])

// A command to start and the names of presets, which a backslash would change
const EXACT_OPTIONS: ReadonlySet<string> = new Set(['--open', '--presets'])

// Git Bash leaves it as it is, slashes and all
const NO_PATH_OF_GIT_BASH = /^[a-z\d.*][\w./*-]*$/i

/**
 * The line that runs bfind with the words of a search in the shell: each word is read as it is, and none as code. The
 * words name each option by its long flag.
 */
export function commandLineForShell(words: readonly string[], shell: Shell): string {
  const typed = shell === 'bash' && isWindows() ? wordsForGitBash(words) : words
  return [
    'bfind',
    ...typed.map((word) => {
      return quoteForShell(word, shell)
    }),
  ].join(' ')
}

// Git Bash makes a Windows path of a word with a slash, as of /x/i, !/x, a=/x
function wordsForGitBash(words: readonly string[]): string[] {
  let option = ''
  return words.map((word) => {
    const [, longOption, ownValue] = OWN_VALUE.exec(word) ?? []
    if (longOption) {
      option = longOption
      return `${option}=${valueForGitBash(ownValue, option)}`
    }
    if (word.startsWith('-')) {
      option = word
      return word
    }
    return valueForGitBash(word, option)
  })
}

// A glob and a directory mean the same with backslashes
function valueForGitBash(value: string, option: string): string {
  if (EXACT_OPTIONS.has(option) || NO_PATH_OF_GIT_BASH.test(value)) {
    return value
  }
  return REGEX_OPTIONS.has(option) ? termForGitBash(value) : value.replaceAll('/', '\\')
}
