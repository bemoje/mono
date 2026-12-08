import { AutocompleteMultiselectPrompt } from '@bemoje/prompt/AutocompleteMultiselectPrompt'
import type { ContentSearchProgress } from './createContentSearch'
import type { LiveIndex } from './LiveIndex'
import type { SearchOptions } from './SearchOptions'
import { alternatives } from '../../util/alternatives'
import { colorMatchingParts } from './colorMatchingParts'
import colors from 'ansi-colors'
import { createContentSearch } from './createContentSearch'
import { formatExtensionCounts } from './formatExtensionCounts'
import { isCancel } from '@clack/prompts'
import { splitWords } from '../../util/splitWords'

/**
 * Searches as the user types, in a prompt where any number of the paths found can be selected. Prints those selected
 * and copies them to the clipboard, one a line. What is typed is read as the options of `bfind search` (`parseInput`):
 * `key1 key2 -f someMethodName`. It starts with `initialInput` typed, and shows at most `maxOptions` paths (all
 * when it is zero). The contents of the files (`-f`) are searched in the background: the matches show as they are
 * found. The index (`openIndex`) may change while the prompt is open: what is typed is then searched anew.
 */
export async function interactiveSearch(
  openIndex: (onChange: () => void) => LiveIndex,
  parseInput: (words: string[]) => SearchOptions,
  initialInput: string,
  maxOptions: number
): Promise<void> {
  const MAX_OPTIONS = maxOptions || Infinity
  const contentSearch = createContentSearch(() => prompt.refresh())
  const index = openIndex(() => {
    found = undefined
    prompt.refresh()
  })
  // What was found for what is typed: the prompt asks again for the same input when the contents search goes on
  let found: { input: string; keys: string[]; paths?: string[]; content?: ContentSearchProgress } | undefined
  const find = (input: string): NonNullable<typeof found> => {
    const o = parseInput(splitWords(input))
    const keys = o.path ?? []
    contentSearch.stop()
    // One character of the path finds too much, and nothing typed finds everything. Without terms of the path, those of
    // the content or extensions search every path.
    if (keys.length ? keys.flatMap(alternatives).join('').length < 2 : !o.file?.length && !o.ext?.length) {
      return { input, keys }
    }
    const paths = index.search(o)
    if (!paths) {
      return { input, keys }
    }
    return { input, keys, paths, content: o.file?.length ? contentSearch.start(paths, o.file) : undefined }
  }

  const prompt: AutocompleteMultiselectPrompt<string> = new AutocompleteMultiselectPrompt<string>({
    message: 'Search files',
    placeholder: 'Type to search... (the options of bfind search work too: -f, -e, -c [dir], -R)',
    initialUserInput: initialInput,
    maxItems: process.stdout.rows ? Math.max(process.stdout.rows - 8, 5) : 20,
    required: true,
    options() {
      if (found?.input !== this.userInput) {
        found = find(this.userInput)
      }
      const paths = found.content?.matches ?? found.paths ?? []
      // What is selected stays, at the top
      const selected = new Set(this.selectedValues)
      return [...selected, ...paths.filter((fspath) => !selected.has(fspath)).slice(0, MAX_OPTIONS)].map(
        (fspath) => {
          return {
            value: fspath,
            label: selected.has(fspath)
              ? colors.green(fspath)
              : colorMatchingParts(fspath, found!.keys.flatMap(alternatives)),
          }
        }
      )
    },
    // The options are what is found for what is typed
    filter: () => true,
    footer: () => {
      const status = index.status()
      if (!found?.paths) {
        return status
      }
      const { paths, content } = found
      const matches = content?.matches.length ?? paths.length
      const shown = matches > MAX_OPTIONS ? `, the first ${MAX_OPTIONS} shown` : ''
      const searching =
        content && !content.done ? `, ${content.searched} of ${content.total} files searched...` : ''
      // The extensions of the matches, the most first, as many as fit in a line beside the bar of the prompt
      const exts = formatExtensionCounts(content?.matches ?? paths, (process.stdout.columns || 80) - 3)
      const counts = `${matches} ${matches === 1 ? 'match' : 'matches'}${shown}${searching}`
      return [counts, exts, status].filter(Boolean).join('\n')
    },
  })

  const selected = await prompt.start().finally(() => index.close())
  contentSearch.stop()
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
