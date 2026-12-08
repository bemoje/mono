import { AutocompleteMultiselectPrompt } from '@bemoje/prompt/AutocompleteMultiselectPrompt'
import type { SearchOptions } from './SearchOptions'
import { colorMatchingParts } from './printResults/colorMatchingParts'
import colors from 'ansi-colors'
import { escapeRegExp } from 'es-toolkit'
import fs from 'fs-extra'
import { isCancel } from '@clack/prompts'

/** The most paths the prompt shows for what is typed. */
const MAX_OPTIONS = 1000

/** The most paths whose files are searched for `-f`, as each is read while typing. */
const MAX_CONTENT_SEARCH = 1000

/**
 * Searches as the user types, in a prompt where any number of the paths found can be selected. Prints those selected
 * and copies them to the clipboard, one a line. What is typed is read as the command line of `bfind search`
 * (`parseInput`), so that its options can be typed too: `key1 key2 -f someMethodName`.
 */
export async function interactiveSearch(
  searchIndex: (keys: string[], o: SearchOptions) => string[],
  parseInput: (words: string[]) => { keys: string[]; o: SearchOptions }
): Promise<void> {
  const hasTerms = createContentSearch()
  // What was found for what is typed, for the footer: nothing while too little is typed
  let found: { matches: number; contentSearched?: number } | undefined
  const prompt = new AutocompleteMultiselectPrompt<string>({
    message: 'Search the filesystem',
    placeholder: 'Type to search... (the options of bfind search work too: -f, -c, -R, --no-files, --no-dirs)',
    maxItems: process.stdout.rows ? Math.max(process.stdout.rows - 8, 5) : 20,
    required: true,
    options() {
      const { keys, o } = parseInput(this.userInput.trim().split(/\s+/).filter(Boolean))
      // One character finds too much
      let paths = keys.join('').length < 2 ? [] : searchIndex(keys, o)
      found = keys.join('').length < 2 ? undefined : { matches: paths.length }
      if (found && o.fileSearchTerms) {
        found.contentSearched = Math.min(paths.length, MAX_CONTENT_SEARCH)
        paths = paths.slice(0, MAX_CONTENT_SEARCH).filter((fspath) => hasTerms(fspath, o.fileSearchTerms!))
        found.matches = paths.length
      }
      // What is selected stays, at the top
      const selected = new Set(this.selectedValues)
      return [...selected, ...paths.filter((fspath) => !selected.has(fspath)).slice(0, MAX_OPTIONS)].map(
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
      if (!found) {
        return
      }
      const { matches, contentSearched } = found
      const shown = matches > MAX_OPTIONS ? `, the first ${MAX_OPTIONS} shown` : ''
      const searched =
        contentSearched === MAX_CONTENT_SEARCH
          ? `, the contents of the first ${MAX_CONTENT_SEARCH} paths searched`
          : ''
      return `${matches} ${matches === 1 ? 'match' : 'matches'}${shown}${searched}`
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

/**
 * Whether a file has every term in it, ignoring case, as `filterByFileContents` does. Each file is read once, and
 * at once, as the prompt asks for its options while typing.
 */
function createContentSearch(): (fspath: string, terms: string[]) => boolean {
  const contents = new Map<string, string | undefined>()
  return (fspath, terms) => {
    if (!contents.has(fspath)) {
      try {
        contents.set(fspath, fs.readFileSync(fspath, 'utf8'))
      } catch {
        contents.set(fspath, undefined)
      }
    }
    const src = contents.get(fspath)
    return !!src && terms.every((term) => new RegExp(escapeRegExp(term), 'i').test(src))
  }
}
