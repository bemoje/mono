import type { Config } from '../../config'
import type { GivenOption } from '@bemoje/cli/GivenOption'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { Option } from '@bemoje/cli/Option'
import type { RunContext } from '@bemoje/cli/RunContext'
import type { SearchOptions } from './SearchOptions'
import { assertNoRegexMadePath } from './assertNoRegexMadePath'
import { formatOptionsHelp } from './prompt/formatOptionsHelp'
import { getCommandOptions } from '@bemoje/cli/getCommandOptions'
import { interactiveSearch } from './prompt/interactiveSearch'
import { joinWords } from '@bemoje/cli-config/joinWords'
import { loadConfig } from '../../loadConfig'
import { readOptions } from '@bemoje/cli/readOptions'
import { readSearchHistory } from './prompt/searchHistory'
import { readSearchLine } from './prompt/readSearchLine'
import { searchOnce } from './searchOnce'
import { searchOptionsOf } from './searchOptionsOf'
import { toError } from '@bemoje/fn/toError'
import { writeOptionWords } from '@bemoje/cli/writeOptionWords'

const DEFAULTS_NOTE = 'Set defaults of the options in the config: bfind config edit'

// Options that say how the search is started. The prompt does not read them
const START_OPTION_NAMES: ReadonlySet<string> = new Set(['last', 'savePreset'])

type SearchRunContext = Pick<RunContext, 'cmd' | 'argv' | 'logger'> & {
  opts: { interactive?: boolean; last?: boolean; debug?: boolean }
}

// A search of what is typed, with its options as given and what they say
type Typed = { given: GivenOption[]; options: SearchOptions }

/**
 * The action of a search: searches for what the command line asks for, once, or in the prompt, which starts with it
 * typed, when `--interactive` says so, also by a preset. With `--last`, what was searched last is typed before it.
 * With nothing on the command line, it logs the help of bfind.
 */
export async function startSearch(
  ctx: SearchRunContext,
  helpOfBfind: () => string,
  /** those of `bfind index` that decide what the index holds */
  indexOptionsOfBfind: () => readonly Option[]
): Promise<void> {
  if (!ctx.argv.length && !ctx.opts.interactive) {
    ctx.logger.log(helpOfBfind())
    return
  }
  const config = loadConfig()
  const options = promptOptionsOf(ctx.cmd)
  const typed = typedOptionsOf(ctx, options)
  assertNoRegexMadePath(typed)
  const lastLine = ctx.opts.last ? lastSearched(config) : ''
  const search = searchWithoutPrompt(lastLine, typed, options, config)
  if (search) {
    const commandLine = writeOptionWords(search.given, { longNames: true })
    return await searchOnce(config, search.options, commandLine, indexOptionsOfBfind())
  }
  return await interactiveSearch(config, promptTextOf(lastLine, typed), {
    options,
    indexOptions: indexOptionsOfBfind(),
    help: (width, thisSearch) => {
      const { presets } = config
      const layout = { width, thisSearch, presets, note: DEFAULTS_NOTE }
      return formatOptionsHelp(ctx.cmd, options, layout)
    },
    isDebugging: ctx.opts.debug,
  })
}

// Not the builtin ones, nor those that say how the search is started
function promptOptionsOf(cmd: ICommand): Option[] {
  return cmd.options.filter((option) => {
    return !option.builtin && !START_OPTION_NAMES.has(option.name)
  })
}

// As the command line reads them, without those of the run
function typedOptionsOf({ cmd, argv }: SearchRunContext, options: readonly Option[]): GivenOption[] {
  return readOptions(argv, getCommandOptions(cmd)).given.filter(({ option }) => {
    return options.includes(option)
  })
}

function lastSearched({ presets }: Config): string {
  return readSearchHistory(Object.keys(presets)).at(-1) ?? ''
}

// Nothing when the prompt is asked for. What was searched last that cannot be
// read, as with a quote that is not closed, is mended in the prompt
function searchWithoutPrompt(
  lastLine: string,
  typed: readonly GivenOption[],
  options: readonly Option[],
  config: Config
): Typed | undefined {
  let search: Typed
  try {
    const given = [...readSearchLine(lastLine, options), ...typed]
    search = { given, options: searchOptionsOf(given, config) }
  } catch (error) {
    if (searchOptionsOf(typed, config).interactive) {
      return undefined
    }
    throw toError(error)
  }
  return search.options.interactive ? undefined : search
}

// What was searched last as it was typed, then what is given. A space after it:
// the next word is typed at once
function promptTextOf(lastLine: string, typed: readonly GivenOption[]): string {
  const words = writeOptionWords(withImplicitValue(typed))
  const text = [lastLine, joinWords(words)].filter(Boolean).join(' ')
  return text ? `${text} ` : ''
}

// An option that ends the text without its value has its implicit value after
// it, so that the next word typed is not taken for it. Not one that is off
function withImplicitValue(given: readonly GivenOption[]): GivenOption[] {
  const last = given.at(-1)
  const implicitValue = last?.option.implicitValue
  return !last || last.isNegated || last.values.length || implicitValue === undefined
    ? [...given]
    : [...given.slice(0, -1), { ...last, values: [String(implicitValue)] }]
}
