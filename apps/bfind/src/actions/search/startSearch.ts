import type { Config } from '../../config'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { Option } from '@bemoje/cli/Option'
import { Presets } from './Presets'
import type { SearchOptions } from './SearchOptions'
import { assertNoRegexMadePath } from './assertNoRegexMadePath'
import { formatOptionsHelp } from './prompt/formatOptionsHelp'
import { interactiveSearch } from './prompt/interactiveSearch'
import { isGitRoot } from '../../util/isGitRoot'
import { joinWords } from '../../util/joinWords'
import { loadConfig } from '../../loadConfig'
import { optionWordsOf } from './prompt/optionWordsOf'
import { parseSearchInput } from './prompt/parseSearchInput'
import { printSearch } from './printSearch'
import { readSearchHistory } from './prompt/searchHistory'
import { splitWords } from '../../util/splitWords'
import { writeImplicitValues } from './prompt/writeImplicitValues'

// Options that say how the search is started. The prompt does not read them
type StartOptions = { last?: boolean; noInteractive?: boolean }

const START_OPTION_NAMES: ReadonlySet<string> = new Set<keyof StartOptions>(['last', 'noInteractive'])

type SearchRunContext = { cmd: ICommand; args: [presets?: string[]]; opts: SearchOptions & StartOptions }

type PromptReading = { options: Option[]; presets: Presets }

/**
 * The action of `bfind files`: searches for what the command line asks for, in the prompt, which starts with it
 * typed, or at once with `--no-interactive`. What is typed in the prompt is read as the command line is. The presets
 * named on the command line are typed before the rest of it, and a preset typed in the prompt as `+name` is read in
 * place of its name.
 */
export async function startSearch(ctx: SearchRunContext): Promise<void> {
  const config = loadConfig()
  const options = promptOptionsOf(ctx.cmd)
  const reading: PromptReading = { options, presets: new Presets(config.presets, options) }
  assertNoRegexMadePath(ctx.opts)
  const words = commandLineWords(ctx, reading)
  const searchedLast = ctx.opts.last ? readSearchHistory().at(-1) : undefined
  const parse = typedParser(config, reading)
  if (ctx.opts.noInteractive) {
    return await printSearch(config, parse([...splitWords(searchedLast ?? ''), ...words]))
  }
  // What was searched last as it was typed, also with a quote that is not
  // closed, to mend it in the prompt
  const input = [searchedLast, joinWords(words)].filter(Boolean).join(' ')
  // A space after it: the next word is typed at once
  const typed = input ? `${input} ` : ''
  return await interactiveSearch(config, typed, {
    parse,
    help: (width) => {
      return formatOptionsHelp(ctx.cmd, options, width)
    },
    commandLine: (typedWords) => {
      return commandLineOf(reading, typedWords)
    },
  })
}

// At the root of a git repository the search is relative when the config says
// so, unless it is said otherwise
function typedParser(config: Config, reading: PromptReading): (words: string[]) => SearchOptions {
  const isRelativeByDefault = config.relativeAtGitRoot && isGitRoot(process.cwd())
  return (words) => {
    const options = parseTyped(reading, words)
    return isRelativeByDefault ? { relative: true, ...options } : options
  }
}

// A preset typed, as +docs, is read as its words
function parseTyped({ options, presets }: PromptReading, words: string[]): SearchOptions {
  const typed = presets.splitTyped(words)
  // The words of the presets start with an option, which ends the values of the
  // option before them
  return parseSearchInput(options, [...typed.others, ...presets.wordsOf(typed.presets)])
}

// For `bfind files`: presets stay as typed, and globs typed without an option
// go after `--filepath`, as the command line takes them
function commandLineOf({ options, presets }: PromptReading, words: string[]): string[] {
  const typed = presets.splitTyped(words)
  return [...typed.presets, ...optionWordsOf(options, parseSearchInput(options, typed.others))]
}

// Not the builtin ones, nor those that say how the search is started
function promptOptionsOf(cmd: ICommand): Option[] {
  return cmd.options.filter((option) => {
    return !option.builtin && !START_OPTION_NAMES.has(option.name)
  })
}

// The words of the presets named, then the options given: of those, the ones
// that the prompt reads
function commandLineWords({ args, opts }: SearchRunContext, { options, presets }: PromptReading): string[] {
  const [typedPresets = []] = args
  return [...writeImplicitValues(presets.wordsOf(typedPresets), options), ...optionWordsOf(options, opts)]
}
