import type { Shell } from './Shell'
import { commandLineForShell } from './commandLineForShell'
import fs from 'fs-extra'
import { runningWrapper } from './runningWrapper'

// A control character, as the history has a command a line. PowerShell makes
// the home directory of a ~, also in quotes
const UNWRITABLE_WORD: Readonly<Record<Shell, RegExp>> = {
  powershell: /\p{Cc}|^~(?:[\\/]\S*)?$/u,
  bash: /\p{Cc}/u,
}

/**
 * Gives the command line of a search to the wrapper that runs bfind, if one does, for the history of its shell. Not one
 * with a word that the shell cannot read back from a line, as one with a line break. A failure is told of only with
 * `isDebugging`.
 */
export function handCommandToShell(
  words: readonly string[],
  { isDebugging = false }: { isDebugging?: boolean } = {}
): void {
  const wrapper = runningWrapper()
  if (!wrapper || words.some(isUnwritableIn(wrapper.shell))) {
    return
  }
  try {
    // r+ makes no file
    fs.writeFileSync(wrapper.filepath, commandLineForShell(words, wrapper.shell), { flag: 'r+' })
  } catch (error) {
    if (isDebugging) {
      console.error(error)
    }
  }
}

function isUnwritableIn(shell: Shell): (word: string) => boolean {
  return (word) => {
    return UNWRITABLE_WORD[shell].test(word)
  }
}
