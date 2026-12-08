import { AutocompleteMultiselectPrompt } from '@bemoje/prompt/AutocompleteMultiselectPrompt'
import { colorMatchingParts } from './printResults/colorMatchingParts'
import colors from 'ansi-colors'
import { isCancel } from '@clack/prompts'

/** The most paths the prompt shows for what is typed. */
const MAX_OPTIONS = 1000

/**
 * Searches as the user types, in a prompt where any number of the paths found can be selected. Prints those selected
 * and copies them to the clipboard, one a line.
 */
export async function interactiveSearch(searchIndex: (keys: string[]) => string[]): Promise<void> {
  // How many paths were found for what is typed: none while nothing is
  let matches: number | undefined
  const prompt = new AutocompleteMultiselectPrompt<string>({
    message: 'Search the filesystem',
    placeholder: 'Type to search...',
    maxItems: process.stdout.rows ? Math.max(process.stdout.rows - 7, 5) : 20,
    required: true,
    options() {
      const keys = this.userInput.trim().split(/\s+/).filter(Boolean)
      // One character finds too much
      const found = keys.join('').length < 2 ? [] : searchIndex(keys)
      matches = keys.join('').length < 2 ? undefined : found.length
      // What is selected stays, at the top
      const selected = new Set(this.selectedValues)
      return [...selected, ...found.filter((fspath) => !selected.has(fspath)).slice(0, MAX_OPTIONS)].map(
        (fspath) => {
          return {
            value: fspath,
            label: selected.has(fspath) ? colors.green(fspath) : colorMatchingParts(fspath, keys),
          }
        }
      )
    },
    // The options are what is found for what is typed
    filter: () => true,
    footer: () => {
      if (matches === undefined) {
        return
      }
      const shown = matches > MAX_OPTIONS ? `, the first ${MAX_OPTIONS} shown` : ''
      return `${matches} ${matches === 1 ? 'match' : 'matches'}${shown}`
    },
  })

  const selected = await prompt.start()
  if (isCancel(selected)) {
    return
  }
  for (const fspath of selected) {
    console.log(fspath)
  }
  // Imported where it runs: the bundle is CommonJS, and its interop with this ES module misses the default export
  const { default: clipboard } = await import('clipboardy')
  await clipboard.write(selected.join('\n'))
  console.log(
    colors.dim(`Copied ${selected.length} ${selected.length === 1 ? 'path' : 'paths'} to the clipboard.`)
  )
}
