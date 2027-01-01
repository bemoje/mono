import type { SearchActions } from './searchActions'
import colors from 'ansi-colors'
import { commandLineForShell } from '../../shell/commandLineForShell'
import { countOf } from '../../util/countOf'
import { isWindows } from '@bemoje/os/isWindows'
import { openFiles } from './openFiles'
import { pathWithPlace } from './content/places'
import { runningWrapper } from '../../shell/runningWrapper'

// The files, the command line that finds them, and the `line:column` of those
// whose path is shown with one
type Selection = { fspaths: string[]; commandLine: string[]; places: ReadonlyMap<string, string> }

const TO_CLIPBOARD: Readonly<Record<NonNullable<SearchActions['clip']>, (selection: Selection) => Promise<void>>> =
  { paths: copyPaths, command: copyCommand }

/**
 * Does the actions with the files: prints their paths, copies, and opens them, in that order. With them come the
 * words of the command line of bfind that searches for them. A path that is printed or copied has its place after it.
 * What is said of an action goes to stderr, so that stdout holds only paths.
 */
export async function runSearchActions({ pipe, clip, open }: SearchActions, selection: Selection): Promise<void> {
  if (pipe) {
    printPaths(selection)
  }
  if (clip) {
    await TO_CLIPBOARD[clip](selection)
  }
  if (open !== undefined) {
    openFiles(open, selection.fspaths, selection.places)
  }
}

function printPaths(selection: Selection): void {
  for (const shownPath of shownPathsOf(selection)) {
    console.log(shownPath)
  }
}

async function copyPaths(selection: Selection): Promise<void> {
  await copyToClipboard(shownPathsOf(selection).join('\n'), countOf(selection.fspaths.length, 'path'))
}

function shownPathsOf({ fspaths, places }: Selection): string[] {
  return fspaths.map((fspath) => {
    return pathWithPlace(fspath, places.get(fspath))
  })
}

async function copyCommand({ commandLine }: Selection): Promise<void> {
  const shell = runningWrapper()?.shell ?? (isWindows() ? 'powershell' : 'bash')
  const command = commandLineForShell(commandLine, shell)
  await copyToClipboard(command, `the command: ${command}`)
}

async function copyToClipboard(text: string, what: string): Promise<void> {
  // Imported where it runs: the bundle is CommonJS, and its interop with this
  // ES module misses the default export
  await (await import('clipboardy')).default.write(text)
  console.error(colors.dim(`Copied ${what} to the clipboard.`))
}
