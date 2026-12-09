import type { SearchAction } from './chooseActions'
import colors from 'ansi-colors'
import { isWindows } from '@bemoje/os/isWindows'
import { openInEditor } from './openInEditor'
import { openWithDefaultApp } from './openWithDefaultApp'
import { splitWords } from '../../../util/splitWords'

/** Does the actions with the files selected in the prompt of the search, of which `input` is what was typed. */
export async function runSearchActions(actions: SearchAction[], fspaths: string[], input: string): Promise<void> {
  if (actions.includes('print')) {
    for (const fspath of fspaths) {
      console.log(fspath)
    }
  }
  if (actions.includes('copyPaths')) {
    await copy(fspaths.join('\n'), `${fspaths.length} ${fspaths.length === 1 ? 'path' : 'paths'}`)
  }
  if (actions.includes('copyCommand')) {
    const command = ['bfind', 's', ...splitWords(input).map(quoteForShell)].join(' ')
    await copy(command, `the command: ${command}`)
  }
  if (actions.includes('openInEditor')) {
    await openInEditor(fspaths)
  }
  if (actions.includes('openWithDefaultApp')) {
    await openWithDefaultApp(fspaths)
  }
}

async function copy(text: string, what: string): Promise<void> {
  // Imported where it runs: the bundle is CommonJS, and its interop with this ES module misses the default export
  const { default: clipboard } = await import('clipboardy')
  await clipboard.write(text)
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
