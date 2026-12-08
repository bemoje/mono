import { AutocompleteMultiselectPrompt } from '@bemoje/prompt/AutocompleteMultiselectPrompt'
import type { SearchOptions } from './SearchOptions'
import { colorMatchingParts } from './colorMatchingParts'
import colors from 'ansi-colors'
import { escapeRegExp } from 'es-toolkit'
import fs from 'fs-extra'
import { isCancel } from '@clack/prompts'

/** The most paths whose files are searched for `-f`, as each is read while typing (once: it is kept). */
const MAX_CONTENT_SEARCH = 10_000

/** A file larger than this is not searched for `-f`: most often it is no text, or made by a program. */
const MAX_CONTENT_BYTES = 1_000_000

/**
 * Searches as the user types, in a prompt where any number of the paths found can be selected. Prints those selected
 * and copies them to the clipboard, one a line. What is typed is read as the options of `bfind search` (`parseInput`):
 * `key1 key2 -f someMethodName`. It starts with `initialInput` typed, and shows at most `maxOptions` paths (all
 * when it is zero).
 */
export async function interactiveSearch(
  searchIndex: (o: SearchOptions) => string[],
  parseInput: (words: string[]) => SearchOptions,
  initialInput: string,
  maxOptions: number
): Promise<void> {
  const MAX_OPTIONS = maxOptions || Infinity
  const hasTerms = createContentSearch()
  // What was found for what is typed, for the footer: nothing while too little is typed
  let found: { matches: number; contentSearched?: number } | undefined
  const prompt = new AutocompleteMultiselectPrompt<string>({
    message: 'Search files',
    placeholder: 'Type to search... (the options of bfind search work too: -f, -c, -R)',
    initialUserInput: initialInput,
    maxItems: process.stdout.rows ? Math.max(process.stdout.rows - 8, 5) : 20,
    required: true,
    options() {
      const o = parseInput(this.userInput.trim().split(/\s+/).filter(Boolean))
      const keys = o.path ?? []
      // One character of the path finds too much, and nothing typed finds everything. Only terms of the content search
      // every path.
      const searches = keys.length ? keys.join('').length >= 2 : !!o.file?.length
      let paths = searches ? searchIndex(o) : []
      found = searches ? { matches: paths.length } : undefined
      if (found && o.file?.length) {
        found.contentSearched = Math.min(paths.length, MAX_CONTENT_SEARCH)
        paths = paths.slice(0, MAX_CONTENT_SEARCH).filter((fspath) => hasTerms(fspath, o.file!))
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
 * Whether a file has every term in it, ignoring case. Each file is read once, and
 * at once, as the prompt asks for its options while typing.
 */
function createContentSearch(): (fspath: string, terms: string[]) => boolean {
  const contents = new Map<string, string | undefined>()
  return (fspath, terms) => {
    if (!contents.has(fspath)) {
      try {
        contents.set(
          fspath,
          fs.statSync(fspath).size > MAX_CONTENT_BYTES ? undefined : fs.readFileSync(fspath, 'utf8')
        )
      } catch {
        contents.set(fspath, undefined)
      }
    }
    const src = contents.get(fspath)
    return !!src && terms.every((term) => new RegExp(escapeRegExp(term), 'i').test(src))
  }
}
