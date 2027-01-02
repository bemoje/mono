import type { Arguments } from '@bemoje/cli/Arguments'
import type { GivenOption } from '@bemoje/cli/GivenOption'
import type { Option } from '@bemoje/cli/Option'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { Options } from '@bemoje/cli/Options'
import type { ConfigPlugin } from '@bemoje/cli-config/ConfigPlugin'
import type { RunContext } from '@bemoje/cli/RunContext'
import type { SearchOptions } from './SearchOptions'
import type { SubCommands } from '@bemoje/cli/SubCommands'
import { assertNoRegexMadePath } from './assertNoRegexMadePath'
import { assertSearchNumbers } from './assertSearchNumbers'
import { formatOptionsHelp } from './prompt/formatOptionsHelp'
import { getCommandOptions } from '@bemoje/cli/getCommandOptions'
import { givenArgumentsOf } from '@bemoje/cli/givenArgumentsOf'
import { interactiveSearch } from './prompt/interactiveSearch'
import { isHelpOnlySearch } from './isHelpOnlySearch'
import { joinWords } from '@bemoje/cli-config/joinWords'
import { promptOptionsOf } from './promptOptionsOf'
import { readOptions } from '@bemoje/cli/readOptions'
import { readSearchHistory } from './prompt/searchHistory'
import { readSearchLine } from './prompt/readSearchLine'
import { searchOnce } from './searchOnce'
import { searchOptionsOf } from './searchOptionsOf'
import { toError } from '@bemoje/fn/toError'
import { writeOptionWords } from '@bemoje/cli/writeOptionWords'
import { writeSearchWords } from './writeSearchWords'

const DEFAULTS_NOTE = 'Set defaults of the options in the config: bfind config edit'

type SearchCommand = RunContext<Arguments, Options, SubCommands, { config: ConfigPlugin }>

type SearchRunContext = Pick<SearchCommand, 'cmd' | 'argv' | 'logger'> & {
  opts: { interactive?: boolean; last?: boolean; debug?: boolean; reindexAfterMinutes: number }
}

// A search of what is typed, with its options as given and what they say, and
// how old the index may be when that is given
type Typed = { given: GivenOption[]; options: SearchOptions; reindexAfterMinutes?: number }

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
  /** `bfind index`, whose options decide what the index holds */
  indexCommandOfBfind: () => ICommand
): Promise<void> {
  if (isHelpOnlySearch(ctx)) {
    ctx.logger.log(helpOfBfind())
    return
  }
  assertSearchNumbers({ reindexAfterMinutes: ctx.opts.reindexAfterMinutes })
  const { lines, ofLines } = ctx.cmd.plugins.config.presetsOf(ctx.cmd)
  // one reading of the file for all that follows
  const presets = ofLines(lines)
  // one that cannot be read fails here, named or not
  presets.assertValid()
  const options = promptOptionsOf(ctx.cmd)
  const read = readOptions(ctx.argv, getCommandOptions(ctx.cmd))
  const argumentGlobs = givenArgumentsOf(ctx.cmd, read.args)
  const given = [...argumentGlobs, ...read.given]
  // by name: an option as a command has it may be a copy
  const typed = given.filter(({ option }) => {
    return (
      option.isArgument ||
      options.some(({ long }) => {
        return long === option.long
      })
    )
  })
  assertNoRegexMadePath(typed)
  const lastLine = ctx.opts.last ? lastSearched(presets.lines) : ''
  const from = { cmd: ctx.cmd, presets }
  const search = searchAfterLast(lastLine, { given, typed }, options, from)
  const reindexAfterMinutes = search?.reindexAfterMinutes ?? ctx.opts.reindexAfterMinutes
  if (search && !search.options.interactive) {
    const commandLine = writeSearchWords(search.given, ctx.cmd)
    const index = { reindexAfterMinutes, indexCommand: indexCommandOfBfind() }
    return await searchOnce(search.options, commandLine, index)
  }
  return await interactiveSearch(promptTextOf(lastLine, typed), {
    cmd: ctx.cmd,
    presets,
    options,
    indexCommand: indexCommandOfBfind(),
    reindexAfterMinutes,
    help: (width, thisSearch) => {
      const layout = { width, thisSearch, presets: presets.lines, note: DEFAULTS_NOTE }
      return formatOptionsHelp(ctx.cmd, options, layout)
    },
    isDebugging: ctx.opts.debug,
  })
}

function lastSearched(presets: Readonly<Record<string, string>>): string {
  return readSearchHistory(Object.keys(presets)).at(-1) ?? ''
}

// Nothing for what was searched last that cannot be read, as with a quote that
// is not closed, when the prompt is asked for: it is mended there. Of all that
// is given, `typed` is what the prompt reads too
function searchAfterLast(
  lastLine: string,
  { given, typed }: { given: readonly GivenOption[]; typed: readonly GivenOption[] },
  options: readonly Option[],
  from: From
): Typed | undefined {
  try {
    const last = readSearchLine(lastLine, { cmd: from.cmd, options })
    const { reindexAfterMinutes } = searchOptionsOf([...last, ...given], from)
    const search = [...last, ...typed]
    return { given: search, options: searchOptionsOf(search, from), reindexAfterMinutes }
  } catch (error) {
    if (searchOptionsOf(typed, from).interactive) {
      return undefined
    }
    throw toError(error)
  }
}

// The globs without an option, what was searched last as it was typed, then the options
// given. A space after it: the next word is typed at once
function promptTextOf(lastLine: string, typed: readonly GivenOption[]): string {
  // the globs without an option first and as they are: a list would take one after it, also
  // one of the last line, and the prompt reads `--` as one of them
  const argumentGlobs = typed.flatMap(({ option, values }) => {
    return option.isArgument ? values : []
  })
  const ofOptions = typed.filter(({ option }) => {
    return !option.isArgument
  })
  const words = writeOptionWords(withImplicitValue(ofOptions))
  const text = [joinWords(argumentGlobs), lastLine, joinWords(words)].filter(Boolean).join(' ')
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
