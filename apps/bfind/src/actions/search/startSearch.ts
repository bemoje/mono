import type { GivenOption } from '@bemoje/cli/GivenOption'
import type { Option } from '@bemoje/cli/Option'
import type { RunContext } from '@bemoje/cli/RunContext'
import type { SearchOptions } from './SearchOptions'
import { assertNoRegexMadePath } from './assertNoRegexMadePath'
import { assertNotBelowZero } from '../../util/assertNotBelowZero'
import { formatOptionsHelp } from './prompt/formatOptionsHelp'
import { getCommandOptions } from '@bemoje/cli/getCommandOptions'
import { interactiveSearch } from './prompt/interactiveSearch'
import { joinWords } from '@bemoje/cli-config/joinWords'
import { presetsOf } from '@bemoje/cli-config/presetsOf'
import { promptOptionsOf } from './promptOptionsOf'
import { readOptions } from '@bemoje/cli/readOptions'
import { readSearchHistory } from './prompt/searchHistory'
import { readSearchLine } from './prompt/readSearchLine'
import { searchOnce } from './searchOnce'
import { searchOptionsOf } from './searchOptionsOf'
import { toError } from '@bemoje/fn/toError'
import { writeOptionWords } from '@bemoje/cli/writeOptionWords'

const DEFAULTS_NOTE = 'Set defaults of the options in the config: bfind config edit'

type SearchRunContext = Pick<RunContext, 'cmd' | 'argv' | 'logger'> & {
  opts: { interactive?: boolean; last?: boolean; debug?: boolean; reindexAfterMinutes: number }
}

// A search of what is typed, with its options as given and what they say
type Typed = { given: GivenOption[]; options: SearchOptions }

// what the options of a search are read by
type From = Parameters<typeof searchOptionsOf>[1]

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
  const { reindexAfterMinutes } = ctx.opts
  assertNotBelowZero('--reindex-after-minutes', reindexAfterMinutes)
  const { lines: presets, assertValid } = presetsOf(ctx.cmd)
  // one that cannot be read fails here, named or not
  assertValid()
  const options = promptOptionsOf(ctx.cmd)
  const typed = typedOptionsOf(ctx, options)
  assertNoRegexMadePath(typed)
  const lastLine = ctx.opts.last ? lastSearched(presets) : ''
  const from = { cmd: ctx.cmd, presets }
  const search = searchWithoutPrompt(lastLine, typed, options, from)
  if (search) {
    const commandLine = writeOptionWords(search.given, { longNames: true })
    const index = { reindexAfterMinutes, indexOptions: indexOptionsOfBfind() }
    return await searchOnce(search.options, commandLine, index)
  }
  return await interactiveSearch(promptTextOf(lastLine, typed), {
    cmd: ctx.cmd,
    presets,
    options,
    indexOptions: indexOptionsOfBfind(),
    reindexAfterMinutes,
    help: (width, thisSearch) => {
      const layout = { width, thisSearch, presets, note: DEFAULTS_NOTE }
      return formatOptionsHelp(ctx.cmd, options, layout)
    },
    isDebugging: ctx.opts.debug,
  })
}

// As the command line reads them, without those of the run
function typedOptionsOf({ cmd, argv }: SearchRunContext, options: readonly Option[]): GivenOption[] {
  return readOptions(argv, getCommandOptions(cmd)).given.filter(({ option }) => {
    return options.includes(option)
  })
}

function lastSearched(presets: Readonly<Record<string, string>>): string {
  return readSearchHistory(Object.keys(presets)).at(-1) ?? ''
}

// Nothing when the prompt is asked for. What was searched last that cannot be
// read, as with a quote that is not closed, is mended in the prompt
function searchWithoutPrompt(
  lastLine: string,
  typed: readonly GivenOption[],
  options: readonly Option[],
  from: From
): Typed | undefined {
  let search: Typed
  try {
    const given = [...readSearchLine(lastLine, options), ...typed]
    search = { given, options: searchOptionsOf(given, from) }
  } catch (error) {
    if (searchOptionsOf(typed, from).interactive) {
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
