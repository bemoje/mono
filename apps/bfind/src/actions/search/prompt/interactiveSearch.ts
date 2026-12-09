import { AutocompleteMultiselectPrompt } from '@bemoje/prompt/AutocompleteMultiselectPrompt'
import type { Found } from '../createSearch'
import type { LiveIndex } from '../paths/LiveIndex'
import type { SearchAction } from './chooseActions'
import type { SearchOptions } from '../SearchOptions'
import { alternatives } from '../../../util/alternatives'
import { chooseActions } from './chooseActions'
import { colorMatchingParts } from './colorMatchingParts'
import colors from 'ansi-colors'
import { createSearch } from '../createSearch'
import { formatExtensionCounts } from './formatExtensionCounts'
import { isCancel } from '@clack/prompts'
import { readSearchHistory } from './searchHistory'
import { runSearchActions } from './runSearchActions'
import { saveToSearchHistory } from './searchHistory'
import { splitWords } from '../../../util/splitWords'

/** Whether what is typed ends with a `?` as a word of its own, which asks for the help of the options. */
function asksForHelp(input: string): boolean {
  return input !== withoutHelp(input)
}

/** What is typed without a `?` last, as a word of its own, which asks for the help of the options. */
function withoutHelp(input: string): string {
  return input.replace(/(?:^|\s)\?\s*$/, '')
}

/**
 * Searches as the user types, in a prompt where any number of the paths found can be selected. Prints those selected
 * and copies them to the clipboard, one a line, or with ctrl+o asks what to do with them (`chooseActions`).
 * What is typed is read as the options of `bfind search` (`parseInput`): `key1 key2 -f someMethodName`. It starts
 * with `initialInput` typed, and shows at most `maxOptions` paths (all when it is zero). The contents of the files
 * (`-f`) are searched in the background: the matches show as they are found. The index (`openIndex`) may change
 * while the prompt is open: what is typed is then searched anew. Page up/down
 * type what was searched before. A `?` typed last, as a word of its own, shows `optionsHelp`.
 */
export async function interactiveSearch(
  openIndex: (onChange: () => void) => LiveIndex,
  parseInput: (words: string[]) => SearchOptions,
  initialInput: string,
  maxOptions: number,
  optionsHelp: (width: number) => string
): Promise<void> {
  const MAX_OPTIONS = maxOptions || Infinity
  const index = openIndex(() => {
    found = undefined
    prompt.refresh()
  })
  const search = createSearch(index, () => prompt.refresh())
  // What was found for what is typed: the prompt asks again for the same input when the contents search goes on
  let found: (Found & { input: string }) | undefined
  const find = (input: string): NonNullable<typeof found> => {
    return { input, ...search.find(parseInput(splitWords(withoutHelp(input)))) }
  }

  const prompt: AutocompleteMultiselectPrompt<string> = new AutocompleteMultiselectPrompt<string>({
    message: 'Search files',
    placeholder: 'Type to search... (the options of bfind search work too: end with ? to see them)',
    initialUserInput: initialInput,
    history: readSearchHistory(),
    maxItems: process.stdout.rows ? Math.max(process.stdout.rows - 8, 5) : 20,
    required: true,
    secondConfirm: {
      key: 'o',
      label: 'choose what to do',
      when: (values) => values.length > 0,
    },
    options() {
      // The help of the options shows in place of the paths
      if (asksForHelp(this.userInput)) {
        return []
      }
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
              : colorMatchingParts(fspath, found!.terms.flatMap(alternatives)),
          }
        }
      )
    },
    // The options are what is found for what is typed
    filter: () => true,
    noMatches: () => (asksForHelp(prompt.userInput) ? undefined : 'No matches'),
    footer: () => {
      const status = index.status()
      if (asksForHelp(prompt.userInput)) {
        return [optionsHelp((process.stdout.columns || 80) - 3), status].filter(Boolean).join('\n')
      }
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

  search.stop()
  if (isCancel(selected)) {
    return
  }
  const input = withoutHelp(prompt.userInput)
  saveToSearchHistory(input)
  const DEFAULT_ACTIONS: SearchAction[] = ['print', 'copyPaths']
  const actions = prompt.confirmedWithSecond ? await chooseActions(selected.length) : DEFAULT_ACTIONS
  if (!actions) {
    return
  }
  await runSearchActions(actions, selected, input)
}
