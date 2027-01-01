import type { SearchActions } from './searchActions'
import { openWithCommand } from './openWithCommand'
import { openWithDefaultApp } from './openWithDefaultApp'

const MAX_FILES_FOR_THE_OS = 3
const MAX_FILES_FOR_A_COMMAND = 25

/** How many files are opened at most: with the launch command, or with the app of the OS when it is empty. */
export function maxFilesToOpen(launch: string): number {
  return wordsOf(launch).length ? MAX_FILES_FOR_A_COMMAND : MAX_FILES_FOR_THE_OS
}

/** What opening with the launch command, or with the app of the OS when it is empty, is called. */
export function openingLabel(launch: string): string {
  const words = wordsOf(launch)
  return words.length ? `Open each with ${words.join(' ')}` : 'Open each with the app of the OS for its type'
}

/** Why so many files are not opened. Nothing when they are, or are not to be opened. */
export function openProblem({ open }: SearchActions, count: number): string | undefined {
  return open !== undefined && count > maxFilesToOpen(open)
    ? `${openingLabel(open)}: at most ${maxFilesToOpen(open)} files.`
    : undefined
}

/**
 * Opens each file with the launch command, or with the app of the OS when it is empty, without waiting for it: a file
 * with a `line:column` at that place, where the command takes one.
 */
export function openFiles(launch: string, fspaths: readonly string[], places: ReadonlyMap<string, string>): void {
  const words = wordsOf(launch)
  if (words.length) {
    openWithCommand(words, fspaths, places)
  } else {
    openWithDefaultApp(fspaths)
  }
}

// No shell reads it: it is cut at spaces
function wordsOf(launch: string): string[] {
  return launch.split(' ').filter(Boolean)
}
