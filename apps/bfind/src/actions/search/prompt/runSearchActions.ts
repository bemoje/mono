import type { SearchAction } from './SearchAction'
import colors from 'ansi-colors'
import { countOf } from '../../../util/countOf'
import { isWindows } from '@bemoje/os/isWindows'
import { openInEditor } from './openInEditor'
import { openWithDefaultApp } from './openWithDefaultApp'
import { splitWords } from '../../../util/splitWords'

/** What was selected in the prompt of the search: the files, and what was typed to find them. */
type Selection = { fspaths: string[]; input: string }

/** What each action does. They are done in this order, in whichever order they are chosen. */
const RUNNERS: Record<SearchAction, (selection: Selection) => Promise<void> | void> = {
  print: printPaths,
  copyPaths,
  copyCommand,
  openInEditor: ({ fspaths }) => {
    return openInEditor(fspaths)
  },
  openWithDefaultApp: ({ fspaths }) => {
    return openWithDefaultApp(fspaths)
  },
}

/** Does the actions with the files selected in the prompt of the search, of which `input` is what was typed. */
export async function runSearchActions(actions: SearchAction[], fspaths: string[], input: string): Promise<void> {
  const chosen: ReadonlySet<string> = new Set(actions)
  for (const [action, run] of Object.entries(RUNNERS)) {
    if (chosen.has(action)) {
      await run({ fspaths, input })
    }
  }
}

function printPaths({ fspaths }: Selection): void {
  for (const fspath of fspaths) {
    console.log(fspath)
  }
}

async function copyPaths({ fspaths }: Selection): Promise<void> {
  await copyToClipboard(fspaths.join('\n'), countOf(fspaths.length, 'path'))
}

async function copyCommand({ input }: Selection): Promise<void> {
  const command = ['bfind', 's', ...splitWords(input).map(quoteForShell)].join(' ')
  await copyToClipboard(command, `the command: ${command}`)
}

async function copyToClipboard(text: string, what: string): Promise<void> {
  // Imported where it runs: the bundle is CommonJS, and its interop with this ES module misses the default export
  await (await import('clipboardy')).default.write(text)
  console.log(colors.dim(`Copied ${what} to the clipboard.`))
}

/** A word as a shell reads it as one: in single quotes, unless it has nothing the shell would read otherwise. */
function quoteForShell(word: string): string {
  if (/^[\w./:@%+=,-]+$/.test(word)) {
    return word
  }
  // PowerShell doubles a single quote in single quotes, and a POSIX shell ends the quotes around it
  return `'${word.replaceAll("'", isWindows() ? "''" : "'\\''")}'`
}
