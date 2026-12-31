import type { SearchAction } from './SearchAction'
import colors from 'ansi-colors'
import { countOf } from '../../../util/countOf'
import { isWindows } from '@bemoje/os/isWindows'
import { openInEditor } from './openInEditor'
import { openWithDefaultApp } from './openWithDefaultApp'
import { pathWithPlace } from '../content/places'
import { savePreset } from '../../presets/savePreset'

// The files selected in the prompt, the command line that finds them, and the
// `line:column` of those whose path was shown with one
type Selection = { fspaths: string[]; commandLine: string[]; places: ReadonlyMap<string, string> }

// Actions are done in this order, in whichever order they are chosen
const RUNNERS: Readonly<Record<SearchAction, (selection: Selection) => Promise<void> | void>> = {
  print: printPaths,
  copyPaths,
  copyCommand,
  savePreset: ({ commandLine }) => {
    return savePreset(commandLine)
  },
  openInEditor: ({ fspaths, places }) => {
    return openInEditor(fspaths, places)
  },
  openWithDefaultApp: ({ fspaths }) => {
    return openWithDefaultApp(fspaths)
  },
}

/**
 * Does the actions with the files selected in the prompt of the search. With them come the words of the command
 * line of bfind that searches for what was typed. A path that is printed or copied has its place after it, as it
 * was shown.
 */
export async function runSearchActions(actions: readonly SearchAction[], selection: Selection): Promise<void> {
  const chosen: ReadonlySet<string> = new Set(actions)
  for (const [action, run] of Object.entries(RUNNERS)) {
    if (chosen.has(action)) {
      await run(selection)
    }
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
  const command = ['bfind', ...commandLine.map(quoteForShell)].join(' ')
  await copyToClipboard(command, `the command: ${command}`)
}

async function copyToClipboard(text: string, what: string): Promise<void> {
  // Imported where it runs: the bundle is CommonJS, and its interop with this
  // ES module misses the default export
  await (await import('clipboardy')).default.write(text)
  console.log(colors.dim(`Copied ${what} to the clipboard.`))
}

function quoteForShell(word: string): string {
  if (/^[\w./:@%+=,-]+$/.test(word)) {
    return word
  }
  // PowerShell doubles a single quote in single quotes, and a POSIX shell ends
  // the quotes around it
  return `'${word.replaceAll("'", isWindows() ? "''" : "'\\''")}'`
}
