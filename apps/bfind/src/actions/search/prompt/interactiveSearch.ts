import { AutocompleteMultiselectPrompt } from '@bemoje/prompt/AutocompleteMultiselectPrompt'
import type { Config } from '../../../config'
import type { Found } from '../createSearch'
import type { SearchAction } from './SearchAction'
import type { SearchOptions } from '../SearchOptions'
import { actionsProblem } from './chooseActions'
import { alternatives } from '../../../util/alternatives'
import { chooseActions } from './chooseActions'
import { colorMatchingParts } from './colorMatchingParts'
import colors from 'ansi-colors'
import { createSearch } from '../createSearch'
import { formatExtensionCounts } from './formatExtensionCounts'
import { isCancel } from '@clack/prompts'
import { log } from '@clack/prompts'
import { openLiveIndex } from '../paths/openLiveIndex'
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

/** The options of `bfind search`, as the prompt takes them. */
type CommandOptions = {
  /** reads the words typed as the options: `key1 key2 -f someMethodName` */
  parse: (words: string[]) => SearchOptions
  /** lists them with their descriptions, in lines of at most `width` */
  help: (width: number) => string
}

/**
 * Searches as the user types, in a prompt where any number of the paths found can be selected. Enter does
 * `defaultActions` with those selected; when they have `ask`, or cannot be done with so many files, it asks what to
 * do (`chooseActions`) with them chosen already, as ctrl+o always does. What is typed is read as the options of
 * `bfind search` (`commandOptions`). It starts with `initialInput` typed, and shows at most `maxResults` paths (all
 * when it is zero). The contents of the files (`-f`) are searched in the background: the matches show as they are found. The
 * index is built in the background when there is none or it is outdated, and what is typed is then searched anew.
 * Page up/down type what was searched before. A `?` typed last, as a word of its own, shows the help of the options.
 */
export async function interactiveSearch(
  config: Config,
  initialInput: string,
  commandOptions: CommandOptions
): Promise<void> {
  const { maxResults } = config
  const asks = config.defaultActions.includes('ask')
  const defaultActions = config.defaultActions.filter((action): action is SearchAction => action !== 'ask')
  const MAX_OPTIONS = maxResults || Infinity
  const index = openLiveIndex(config, () => {
    found = undefined
    prompt.refresh()
  })
  const search = createSearch(index, () => prompt.refresh())
  // What was found for what is typed: the prompt asks again for the same input when the contents search goes on
  let found: (Found & { input: string }) | undefined
  const find = (input: string): NonNullable<typeof found> => {
    return { input, ...search.find(commandOptions.parse(splitWords(withoutHelp(input)))) }
  }

  const prompt: AutocompleteMultiselectPrompt<string> = new AutocompleteMultiselectPrompt<string>({
    message: 'Search files',
    placeholder: 'Type to search... (the options of bfind search work too: end with ? to see them)',
    initialUserInput: initialInput,
    history: readSearchHistory(),
    maxItems: process.stdout.rows ? Math.max(process.stdout.rows - 8, 5) : 20,
    required: true,
    // Without default actions, enter asks what to do
    secondConfirm: asks
      ? undefined
      : {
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
        return [commandOptions.help((process.stdout.columns || 80) - 3), status].filter(Boolean).join('\n')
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
  const problem = !asks && actionsProblem(defaultActions, selected.length)
  if (problem) {
    log.warn(`The default actions cannot be done: ${problem}`)
  }
  const ask = asks || problem || prompt.confirmedWithSecond
  const actions = ask ? await chooseActions(selected.length, defaultActions) : defaultActions
  if (!actions) {
    return
  }
  await runSearchActions(actions, selected, input)
}
