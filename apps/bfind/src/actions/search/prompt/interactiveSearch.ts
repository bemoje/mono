import { AutocompleteMultiselectPrompt } from '@bemoje/prompt/AutocompleteMultiselectPrompt'
import type { Config } from '../../../config'
import type { Found } from '../Search'
import type { GivenOption } from '@bemoje/cli/GivenOption'
import { NewestIndex } from '../paths/NewestIndex'
import type { Option } from '@bemoje/cli/Option'
import { Search } from '../Search'
import type { SearchActions } from '../searchActions'
import type { SearchOptions } from '../SearchOptions'
import { chooseActions } from './chooseActions'
import { colorMatchingParts } from './colorMatchingParts'
import colors from 'ansi-colors'
import { countOf } from '../../../util/countOf'
import { formatExtensionCounts } from './formatExtensionCounts'
import { givenUpNotice } from '../givenUpNotice'
import { handCommandToShell } from '../../../shell/handCommandToShell'
import { hasActions } from '../searchActions'
import { isCancel } from '@bemoje/prompt/isCancel'
import { isEqual } from 'es-toolkit/predicate/isEqual'
import { joinWords } from '@bemoje/cli-config/joinWords'
import { log } from '@clack/prompts'
import { openProblem } from '../openFiles'
import { pathWithPlace } from '../content/places'
import { presets } from '../../../presets'
import { readSearchLine } from './readSearchLine'
import { readSearchHistory } from './searchHistory'
import { resolveGivenOptions } from '@bemoje/cli/resolveGivenOptions'
import { runSearchActions } from '../runSearchActions'
import { saveToSearchHistory } from './searchHistory'
import { scrollScreenIntoScrollback } from './scrollScreenIntoScrollback'
import { searchOptionsOf } from '../searchOptionsOf'
import { toError } from '@bemoje/fn/toError'
import { unindexedNotice } from '../unindexedNotice'
import { writeOptionWords } from '@bemoje/cli/writeOptionWords'

const DEFAULT_COLUMNS = 80
const PROMPT_BAR_COLUMNS = 3
const DEFAULT_PATH_ROWS = 20
const MIN_PATH_ROWS = 5
const ROWS_WITHOUT_PATHS = 8

type PromptSettings = {
  /** those that what is typed is read by */
  options: readonly Option[]
  /** lists them with their descriptions, below the line of this search if any, in lines of at most `width` */
  help: (width: number, thisSearch?: string) => string
  /** tells of a failure that the search goes on after */
  isDebugging?: boolean
}

// What a line typed gives, and what its options say
type Typed = { given: GivenOption[]; search: SearchOptions }

type FoundFor = Found & { input: string; unindexed?: string }

/**
 * Searches as the user types, in a prompt where any number of the paths found can be selected. Enter does with those
 * selected the actions that the options typed say; without any, or when they cannot be done with so many files, it
 * asks what to do, with them chosen already, as ctrl+o always does. What is typed is read as the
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
  settings: PromptSettings
): Promise<void> {
  const read = (input: string): Typed => {
    const given = readSearchLine(withoutHelp(input), settings.options)
    return { given, search: searchOptionsOf(given, config) }
  }
  const problemOf = (input: string): string | undefined => {
    try {
      read(input)
      return undefined
    } catch (error) {
      return toError(error).message
    }
  }
  // None for what cannot be read
  const commandLineOf = (input: string): string[] | undefined => {
    return problemOf(input) ? undefined : writeOptionWords(read(input).given, { longNames: true })
  }
  // None for what cannot be read
  const thisSearchOf = (input: string): string | undefined => {
    return problemOf(input) ? undefined : resolvedLine(read(input).given, config, settings.options)
  }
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
    const problem = problemOf(input)
    if (problem) {
      return { input, pathLiterals: [], problem }
    }
    const options = read(input).search
    const result = search.find(options)
    const unindexed = result.paths?.length === 0 ? unindexedNotice(config, index, options) : undefined
    return { input, ...result, unindexed }
  }

  const prompt: AutocompleteMultiselectPrompt<string> = new AutocompleteMultiselectPrompt<string>({
    message: 'Search files',
    placeholder: 'Type to search... (the options of bfind work too: end with ? to see them)',
    initialUserInput: initialInput,
    history: readSearchHistory(Object.keys(config.presets)),
    maxItems: pathRows(),
    required: true,
    validate: () => {
      return problemOf(prompt.userInput)
    },
    secondConfirm: {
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
        return footerLines(settings.help(lineWidth(), thisSearchOf(prompt.userInput)), status)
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
  const { given, search: typed } = read(input)
  const commandLine = writeOptionWords(given, { longNames: true })
  // The shell has the line that started the prompt as it is
  if (!isEqual(commandLine, commandLineOf(initialInput))) {
    handCommandToShell(commandLine, settings)
  }
  const actions = await actionsToDo(typed, selected.length, { isChoosing: prompt.confirmedWithSecond })
  if (actions) {
    const places = placesShown(shown, placeByPath)
    await runSearchActions(actions, { fspaths: selected, commandLine, places })
  }
}

function asksForHelp(input: string): boolean {
  return input !== withoutHelp(input)
}

// A `?` typed last, as a word of its own, asks for the help of the options
function withoutHelp(input: string): string {
  return input.replace(/(?:^|\s)\?\s*$/, '')
}

// The fewest words that, with the default preset read before them, search as
// those given do. What the presets hold is in them, so their names are not
function resolvedLine(given: readonly GivenOption[], config: Config, options: readonly Option[]): string {
  const ofSearch = options.filter(({ name }) => {
    return name !== 'presets'
  })
  const before = presets.expand([], config)
  const typed = presets.expand(given, { ...config, defaultPreset: '' })
  return joinWords(writeOptionWords(resolveGivenOptions(typed, ofSearch, { before }), { longNames: true }))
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

// The user is asked when the options say nothing, when they cannot be done with
// so many files, or when `isChoosing`. Undefined when the user cancels
async function actionsToDo(
  actions: SearchActions,
  count: number,
  { isChoosing }: { isChoosing: boolean }
): Promise<SearchActions | undefined> {
  const problem = openProblem(actions, count)
  if (problem) {
    log.warn(`The actions cannot be done: ${problem}`)
  }
  const isAsked = isChoosing || !hasActions(actions) || problem !== undefined
  return isAsked ? chooseActions(count, actions) : actions
}
