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
import { handCommandToShell } from '../../../shell/handCommandToShell'
import { isCancel } from '@bemoje/prompt/isCancel'
import { isEqual } from 'es-toolkit/predicate/isEqual'
import { log } from '@clack/prompts'
import { pathWithPlace } from '../content/places'
import { readSearchHistory } from './searchHistory'
import { runSearchActions } from './runSearchActions'
import { saveToSearchHistory } from './searchHistory'
import { scrollScreenIntoScrollback } from './scrollScreenIntoScrollback'
import { splitWords } from '../../../util/splitWords'
import { toError } from '@bemoje/fn/toError'
import { unindexedNotice } from '../unindexedNotice'

const DEFAULT_COLUMNS = 80
const PROMPT_BAR_COLUMNS = 3
const DEFAULT_PATH_ROWS = 20
const MIN_PATH_ROWS = 5
const ROWS_WITHOUT_PATHS = 8

// The options of a search, as the prompt takes them
type CommandOptions = {
  /** reads the words typed as the options: `key1 key2 -f someMethodName` */
  parse: (words: string[]) => SearchOptions
  /** lists them with their descriptions, in lines of at most `width` */
  help: (width: number) => string
  /** the words of the command line of bfind that searches for the words typed */
  commandLine: (words: string[]) => string[]
  /** tells of a failure that the search goes on after */
  isDebugging?: boolean
}

type FoundFor = Found & { input: string; unindexed?: string }

type EnterActions = { asks: boolean; actions: SearchAction[] }

/**
 * Searches as the user types, in a prompt where any number of the paths found can be selected. Enter does the actions
 * of `-a` with those selected, or else the default ones of the config; when those say to ask, or cannot be done with
 * so many files, it asks what to do with them chosen already, as ctrl+o always does. What is typed is read as the
 * options of a search. It starts with `initialInput` typed, and shows at most as many paths as the config says
 * (all when that is zero). The contents of the files (`-t`) are searched in the background: the matches show as they
 * are found, and until the first are, what was found before stays. With line numbers, each path is shown with the
 * place of its match, and one selected keeps it while the same regex is placed. The index is built in
 * the background when there is none or it is outdated, and what is typed is then searched anew.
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
  // What the prompt shows: what was found last, unless the search of its
  // contents has not told of itself yet. Then what was shown before stays, so
  // that the paths do not flash away at each key. A problem does not stay: it
  // is of a line that is no longer typed
  let shown: FoundFor | undefined
  // The places shown, by path, all of one regex: a file that is selected keeps
  // its own while that regex is placed, also when the search no longer finds it
  const placeByPath = new Map<string, string>()
  let regexOfPlaces: string | undefined
  const keepPlacesOf = ({ content, placedRegex }: Found) => {
    // Those of another regex are no places of this one
    if (placedRegex && placedRegex !== regexOfPlaces) {
      placeByPath.clear()
      regexOfPlaces = placedRegex
    }
    for (const [fspath, place] of content?.places ?? []) {
      placeByPath.set(fspath, place)
    }
  }
  const find = (input: string): FoundFor => {
    const problem = quoteProblem(input)
    if (problem) {
      return { input, pathLiterals: [], problem }
    }
    const options = commandOptions.parse(splitWords(withoutHelp(input)))
    const result = search.find(options)
    const unindexed = result.paths?.length === 0 ? unindexedNotice(config, index, options) : undefined
    return { input, ...result, unindexed }
  }

  const prompt: AutocompleteMultiselectPrompt<string> = new AutocompleteMultiselectPrompt<string>({
    message: 'Search files',
    placeholder: 'Type to search... (the options of bfind work too: end with ? to see them)',
    initialUserInput: initialInput,
    history: readSearchHistory(),
    maxItems: pathRows(),
    required: true,
    validate: () => {
      return quoteProblem(prompt.userInput)
    },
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
      if (!shown || shown.problem || !awaitsContent(found)) {
        shown = found
      }
      keepPlacesOf(shown)
      return pathOptions(shown, this.selectedValues, maxShown, placesShown(shown, placeByPath))
    },
    // The options are what is found for what is typed
    filter: () => {
      return true
    },
    noMatches: () => {
      return asksForHelp(prompt.userInput) ? undefined : (shown?.problem ?? shown?.unindexed ?? 'No matches')
    },
    footer: () => {
      const status = index.status()
      if (asksForHelp(prompt.userInput)) {
        return footerLines(commandOptions.help(lineWidth()), status)
      }
      return shown?.paths ? footerLines(matchCounts(shown, maxShown), extensionCounts(shown), status) : status
    },
  })

  scrollScreenIntoScrollback(process.stdout)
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
  const commandLine = commandOptions.commandLine(words)
  // The shell has the line that started the prompt as it is
  if (!isEqual(commandLine, commandLineOfInput(initialInput, commandOptions))) {
    handCommandToShell(commandLine, commandOptions)
  }
  const enterActions = enterActionsOf(defaults, commandOptions.parse(words).action)
  const actions = await actionsToDo(enterActions, selected.length, { isChoosing: prompt.confirmedWithSecond })
  if (actions) {
    const places = placesShown(shown, placeByPath)
    await runSearchActions(actions, { fspaths: selected, commandLine, places })
  }
}

// None with a quote that is not closed
function commandLineOfInput(input: string, { commandLine }: CommandOptions): string[] | undefined {
  return quoteProblem(input) ? undefined : commandLine(splitWords(withoutHelp(input)))
}

function asksForHelp(input: string): boolean {
  return input !== withoutHelp(input)
}

// A `?` typed last, as a word of its own, asks for the help of the options
function withoutHelp(input: string): string {
  return input.replace(/(?:^|\s)\?\s*$/, '')
}

// What is wrong with a quote that is not closed, as one is while it is typed
function quoteProblem(input: string): string | undefined {
  try {
    splitWords(withoutHelp(input))
    return undefined
  } catch (error) {
    return toError(error).message
  }
}

// Nothing is known of the contents yet, which reads as nothing found
function awaitsContent({ content }: Found): boolean {
  return !!content && !content.done && content.searched === 0
}

// None when what is shown is of a search that places nothing
function placesShown(
  shown: Found | undefined,
  placeByPath: ReadonlyMap<string, string>
): ReadonlyMap<string, string> {
  return shown?.content?.places ? placeByPath : new Map()
}

// What is selected stays at the top, in green. The other matches follow, with
// the text of the path globs in red
function pathOptions(
  found: Found,
  selectedValues: readonly string[],
  maxShown: number,
  places: ReadonlyMap<string, string>
): { value: string; label: string }[] {
  const selected = new Set(selectedValues)
  const others = matchesOf(found)
    .filter((fspath) => {
      return !selected.has(fspath)
    })
    .slice(0, maxShown)
  return [
    ...[...selected].map((fspath) => {
      return { value: fspath, label: colors.green(pathWithPlace(fspath, places.get(fspath))) }
    }),
    ...others.map((fspath) => {
      const colored = colorMatchingParts(fspath, found.pathLiterals)
      return { value: fspath, label: pathWithPlace(colored, places.get(fspath)) }
    }),
  ]
}

// Those of the content when it is searched, as far as the files are read
function matchesOf(found: Found): string[] {
  return found.content?.matches ?? found.paths ?? []
}

function matchCounts(found: Found, maxShown: number): string {
  const { content } = found
  const matches = matchesOf(found).length
  const shown = matches > maxShown ? `, the first ${maxShown} shown` : ''
  const searching = content && !content.done ? `, ${content.searched} of ${content.total} files searched...` : ''
  const givenUp = content?.tooSlow ? `, ${givenUpNotice(content.tooSlow)}` : ''
  return `${countOf(matches, 'match', 'matches')}${shown}${searching}${givenUp}`
}

function extensionCounts(found: Found): string {
  return formatExtensionCounts(matchesOf(found), lineWidth())
}

function footerLines(...parts: (string | undefined)[]): string {
  return parts.filter(Boolean).join('\n')
}

function lineWidth(): number {
  return (process.stdout.columns || DEFAULT_COLUMNS) - PROMPT_BAR_COLUMNS
}

function pathRows(): number {
  const { rows } = process.stdout
  return rows ? Math.max(rows - ROWS_WITHOUT_PATHS, MIN_PATH_ROWS) : DEFAULT_PATH_ROWS
}

function defaultsOf(config: Config): EnterActions {
  return {
    asks: config.defaultActions.includes('ask'),
    actions: config.defaultActions.filter((action): action is SearchAction => {
      return action !== 'ask'
    }),
  }
}

// The actions of -a, without asking, or else the default ones. An action of -a
// that is none is told of: then it asks, with the others chosen already
function enterActionsOf(defaults: EnterActions, typed: readonly string[] | undefined): EnterActions {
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

// The user is asked when enter says so, when its actions cannot be done with so
// many files, or when `isChoosing`. Undefined when the user cancels
async function actionsToDo(
  enter: EnterActions,
  count: number,
  { isChoosing }: { isChoosing: boolean }
): Promise<SearchAction[] | undefined> {
  const problem = enter.asks ? undefined : actionsProblem(enter.actions, count)
  if (problem) {
    log.warn(`The actions cannot be done: ${problem}`)
  }
  const isAsked = enter.asks || problem !== undefined || isChoosing
  return isAsked ? chooseActions(count, enter.actions) : enter.actions
}
