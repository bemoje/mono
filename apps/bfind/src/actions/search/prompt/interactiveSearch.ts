import { AutocompleteMultiselectPrompt } from '@bemoje/prompt/AutocompleteMultiselectPrompt'
import type { Config } from '../../../config'
import type { Found } from '../Search'
import { NewestIndex } from '../paths/NewestIndex'
import { SEARCH_ACTIONS } from './SearchAction'
import { Search } from '../Search'
import type { SearchAction } from './SearchAction'
import type { SearchOptions } from '../SearchOptions'
import { actionsProblem } from './chooseActions'
import { chooseActions } from './chooseActions'
import { colorMatchingParts } from './colorMatchingParts'
import colors from 'ansi-colors'
import { countOf } from '../../../util/countOf'
import { formatExtensionCounts } from './formatExtensionCounts'
import { givenUpNotice } from '../givenUpNotice'
import { isCancel } from '@bemoje/prompt/isCancel'
import { log } from '@clack/prompts'
import { readSearchHistory } from './searchHistory'
import { runSearchActions } from './runSearchActions'
import { saveToSearchHistory } from './searchHistory'
import { splitWords } from '../../../util/splitWords'

const DEFAULT_COLUMNS = 80
/** The columns that the bar of the prompt takes of a line. */
const BAR_COLUMNS = 3
const DEFAULT_PATH_ROWS = 20
const MIN_PATH_ROWS = 5
/** The rows of the prompt that show no path. */
const OTHER_ROWS = 8

/** The options of `bfind files`, as the prompt takes them. */
type CommandOptions = {
  /** reads the words typed as the options: `key1 key2 -f someMethodName` */
  parse: (words: string[]) => SearchOptions
  /** lists them with their descriptions, in lines of at most `width` */
  help: (width: number) => string
  /** the words of the command line of `bfind files` that searches for the words typed */
  commandLine: (words: string[]) => string[]
}

/** What was found for the `input` typed. */
type FoundFor = Found & { input: string }

/** What enter does: whether it asks what to do each time, and the actions themselves. */
type EnterActions = { asks: boolean; actions: SearchAction[] }

/**
 * Searches as the user types, in a prompt where any number of the paths found can be selected. Enter does the actions
 * of `-a` with those selected, or else `defaultActions`; when those have `ask`, or cannot be done with so many files,
 * it asks what to do (`chooseActions`) with them chosen already, as ctrl+o always does. What is typed is read as the options of
 * `bfind files` (`commandOptions`). It starts with `initialInput` typed, and shows at most `maxResults` paths (all
 * when it is zero). The contents of the files (`-t`) are searched in the background: the matches show as they
 * are found, and until the first are, what was found before stays. The index is built in the background when there
 * is none or it is outdated, and what is typed is then searched anew.
 * Page up/down type what was searched before. A `?` typed last, as a word of its own, shows the help of the options.
 */
export async function interactiveSearch(
  config: Config,
  initialInput: string,
  commandOptions: CommandOptions
): Promise<void> {
  const defaults = defaultsOf(config)
  const maxShown = config.maxResults || Infinity
  const index = new NewestIndex(config, () => {
    found = undefined
    prompt.refresh()
  })
  const search = new Search(index, config.contentSearchMaxSizeMB, () => {
    return prompt.refresh()
  })
  // The prompt asks again for the same input when the contents search goes on
  let found: FoundFor | undefined
  // What the prompt shows: what was found last, unless the search of its contents has not told of itself yet. Then
  // what was shown before stays, so that the paths do not flash away at each key
  let shown: FoundFor | undefined
  const find = (input: string): FoundFor => {
    return { input, ...search.find(commandOptions.parse(splitWords(withoutHelp(input)))) }
  }

  const prompt: AutocompleteMultiselectPrompt<string> = new AutocompleteMultiselectPrompt<string>({
    message: 'Search files',
    placeholder: 'Type to search... (the options of bfind files work too: end with ? to see them)',
    initialUserInput: initialInput,
    history: readSearchHistory(),
    maxItems: pathRows(),
    required: true,
    // Without default actions, enter asks what to do
    secondConfirm: defaults.asks
      ? undefined
      : {
          key: 'o',
          label: 'choose what to do',
          when: (values) => {
            return values.length > 0
          },
        },
    options() {
      // The help of the options shows in place of the paths
      if (asksForHelp(this.userInput)) {
        return []
      }
      if (found?.input !== this.userInput) {
        found = find(this.userInput)
      }
      if (!shown || !awaitsContent(found)) {
        shown = found
      }
      return pathOptions(shown, this.selectedValues, maxShown)
    },
    // The options are what is found for what is typed
    filter: () => {
      return true
    },
    noMatches: () => {
      return asksForHelp(prompt.userInput) ? undefined : (shown?.problem ?? 'No matches')
    },
    footer: () => {
      const status = index.status()
      if (asksForHelp(prompt.userInput)) {
        return lines(commandOptions.help(lineWidth()), status)
      }
      return shown?.paths ? lines(matchCounts(shown, maxShown), extensionCounts(shown), status) : status
    },
  })

  const selected = await prompt.start().finally(() => {
    index.close()
    search.close()
  })

  if (isCancel(selected)) {
    return
  }
  const input = withoutHelp(prompt.userInput)
  saveToSearchHistory(input)
  const words = splitWords(input)
  const enterActions = enterActionsOf(defaults, commandOptions.parse(words).action)
  const actions = await actionsToDo(enterActions, selected.length, prompt.confirmedWithSecond)
  if (actions) {
    await runSearchActions(actions, selected, commandOptions.commandLine(words))
  }
}

/** Whether what is typed ends with a `?` as a word of its own, which asks for the help of the options. */
function asksForHelp(input: string): boolean {
  return input !== withoutHelp(input)
}

/** What is typed without a `?` last, as a word of its own, which asks for the help of the options. */
function withoutHelp(input: string): string {
  return input.replace(/(?:^|\s)\?\s*$/, '')
}

/** Whether the contents are searched and nothing is known of it yet: what was found is the same as nothing found. */
function awaitsContent({ content }: Found): boolean {
  return !!content && !content.done && content.searched === 0
}

/** The files that match: those whose content does, when it is searched, as far as they are read. */
function matchesOf(found: Found): string[] {
  return found.content?.matches ?? found.paths ?? []
}

/**
 * The options of the prompt: what is selected stays, at the top, in green; then at most `maxShown` of the other
 * matches, with what the globs of the path are written with in red.
 */
function pathOptions(
  found: Found,
  selectedValues: string[],
  maxShown: number
): { value: string; label: string }[] {
  const selected = new Set(selectedValues)
  const others = matchesOf(found)
    .filter((fspath) => {
      return !selected.has(fspath)
    })
    .slice(0, maxShown)
  return [
    ...[...selected].map((fspath) => {
      return { value: fspath, label: colors.green(fspath) }
    }),
    ...others.map((fspath) => {
      return { value: fspath, label: colorMatchingParts(fspath, found.pathLiterals) }
    }),
  ]
}

/** How many files match, how many of them show, how far the search of the contents is and what it gave up. */
function matchCounts(found: Found, maxShown: number): string {
  const { content } = found
  const matches = matchesOf(found).length
  const shown = matches > maxShown ? `, the first ${maxShown} shown` : ''
  const searching = content && !content.done ? `, ${content.searched} of ${content.total} files searched...` : ''
  const givenUp = content?.tooSlow ? `, ${givenUpNotice(content.tooSlow)}` : ''
  return `${countOf(matches, 'match', 'matches')}${shown}${searching}${givenUp}`
}

/** The extensions of the matches, the most first, as many as fit in a line of the prompt. */
function extensionCounts(found: Found): string {
  return formatExtensionCounts(matchesOf(found), lineWidth())
}

/** The parts of the footer that there are, a line each. */
function lines(...parts: (string | undefined)[]): string {
  return parts.filter(Boolean).join('\n')
}

/** The characters that fit in a line beside the bar of the prompt. */
function lineWidth(): number {
  return (process.stdout.columns || DEFAULT_COLUMNS) - BAR_COLUMNS
}

/** How many paths the prompt shows at once: what the terminal has rows for. */
function pathRows(): number {
  const { rows } = process.stdout
  return rows ? Math.max(rows - OTHER_ROWS, MIN_PATH_ROWS) : DEFAULT_PATH_ROWS
}

/** The `defaultActions` of the config. */
function defaultsOf(config: Config): EnterActions {
  return {
    asks: config.defaultActions.includes('ask'),
    actions: config.defaultActions.filter((action): action is SearchAction => {
      return action !== 'ask'
    }),
  }
}

/**
 * What enter does: the actions of `-a` when it has any, without asking, or else the default ones. An action of `-a`
 * that is none is told of, and then it asks, with the others chosen already.
 */
function enterActionsOf(defaults: EnterActions, typed: string[] | undefined): EnterActions {
  if (!typed?.length) {
    return defaults
  }
  const unknown = typed.filter((word) => {
    return !isSearchAction(word)
  })
  if (unknown.length) {
    log.warn(`Not an action: ${unknown.join(', ')}. The actions are ${SEARCH_ACTIONS.join(', ')}.`)
  }
  return { asks: unknown.length > 0, actions: typed.filter(isSearchAction) }
}

function isSearchAction(word: string): word is SearchAction {
  return (SEARCH_ACTIONS as readonly string[]).includes(word)
}

/**
 * The actions to do with `count` files: those of enter, or those the user chooses, who is asked when enter says so or
 * its actions cannot be done with so many files, or when `isChoosing`. Nothing when the user cancels.
 */
async function actionsToDo(
  enter: EnterActions,
  count: number,
  isChoosing: boolean
): Promise<SearchAction[] | undefined> {
  const problem = enter.asks ? undefined : actionsProblem(enter.actions, count)
  if (problem) {
    log.warn(`The actions cannot be done: ${problem}`)
  }
  const isAsked = enter.asks || problem !== undefined || isChoosing
  return isAsked ? chooseActions(count, enter.actions) : enter.actions
}
