import type { Config } from '../../config'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { Option } from '@bemoje/cli/Option'
import { Presets } from './Presets'
import type { SearchOptions } from './SearchOptions'
import { assertNoRegexMadePath } from './assertNoRegexMadePath'
import { configFile } from '../../config'
import { formatOptionsHelp } from './prompt/formatOptionsHelp'
import { getCommandOptions } from '@bemoje/cli/getCommandOptions'
import { interactiveSearch } from './prompt/interactiveSearch'
import { isGitRoot } from '../../util/isGitRoot'
import { joinWords } from '../../util/joinWords'
import { loadConfig } from '../../loadConfig'
import { optionWordsOf } from './prompt/optionWordsOf'
import { parseSearchInput } from './prompt/parseSearchInput'
import { presetWordsOf } from '../presets/presetWordsOf'
import { printSearch } from './printSearch'
import { readSearchHistory } from './prompt/searchHistory'
import { setPreset } from '../presets/setPreset'
import { splitWords } from '../../util/splitWords'
import { toError } from '@bemoje/fn/toError'
import { writeImplicitValues } from './prompt/writeImplicitValues'

// Options that say how the search is started. The prompt does not read them
type StartOptions = { last?: boolean; savePreset?: string }

const START_OPTION_NAMES: ReadonlySet<string> = new Set<keyof StartOptions>(['last', 'savePreset'])

type SearchRunContext = {
  cmd: ICommand
  argv: string[]
  args: [presets?: string[]]
  opts: SearchOptions & StartOptions
}

type PromptReading = { options: Option[]; presets: Presets }

/**
 * The action of a search: searches for what the command line asks for, in the prompt, which starts with it typed, or
 * at once when the last of `--interactive` and `--no-interactive` said is the latter, also by a preset. What is typed
 * in the prompt is read as the command line is. The presets named on
 * the command line are typed before the rest of it, and a preset typed in the prompt as `+name` is read in place of
 * its name. The preset `default` is read before all of it, and is not typed. With `--save-preset`, the command line
 * is saved as a preset, and nothing is searched.
 */
export async function startSearch(ctx: SearchRunContext): Promise<void> {
  if (ctx.opts.savePreset !== undefined) {
    return saveAsPreset(ctx.opts.savePreset, ctx)
  }
  const config = loadConfig()
  const reading = readingOf(ctx.cmd, config.presets)
  const { options, presets } = reading
  assertNoRegexMadePath(ctx.opts)
  const [typedPresets = []] = ctx.args
  const words = commandLineWords(presets.withoutDefault(typedPresets), ctx.opts, reading)
  const searchedLast = ctx.opts.last ? readSearchHistory().at(-1) : undefined
  const parse = typedParser(config, reading)
  const unprompted = searchWithoutPrompt(parse, searchedLast, words)
  if (unprompted) {
    return await printSearch(config, unprompted)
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

// Nothing when the prompt is asked for. What was searched last with a quote
// that is not closed is mended in it, unless no prompt is asked for
function searchWithoutPrompt(
  parse: (words: string[]) => SearchOptions,
  searchedLast = '',
  words: string[]
): SearchOptions | undefined {
  let lastWords: string[]
  try {
    lastWords = splitWords(searchedLast)
  } catch (error) {
    if (parse(words).interactive === false) {
      throw toError(error)
    }
    return undefined
  }
  const search = parse([...lastWords, ...words])
  return search.interactive === false ? search : undefined
}

// The words as they were typed. A preset has no preset in it, so with presets
// named it is what they and the options say. The config is not checked first,
// so that a preset that cannot be read can be replaced
function saveAsPreset(name: string, ctx: SearchRunContext): void {
  if (ctx.opts.last) {
    throw new Error('--save-preset saves what is typed and searches nothing: it takes no -l.')
  }
  const [typedPresets = []] = ctx.args
  const words = typedPresets.length
    ? presetWordsOf(commandLineWords(typedPresets, ctx.opts, readingOf(ctx.cmd, configFile.load().presets)))
    : withoutSavePreset(ctx.argv, getCommandOptions(ctx.cmd))
  setPreset(name, words)
}

// Without the option that saves and its name, however written: the flags
// before it in one word, as -R of -Rs, stay
function withoutSavePreset(argv: readonly string[], options: readonly Option[]): string[] {
  const pattern = savePresetPattern(options)
  return argv.flatMap((word, i) => {
    const isName = pattern.exec(argv[i - 1] ?? '')?.groups?.rest === ''
    const saving = pattern.exec(word)?.groups
    if (isName) {
      return []
    }
    if (!saving) {
      return [word]
    }
    return saving.flags ? [`-${saving.flags}`] : []
  })
}

// A word that has the option, and what follows it in the word
function savePresetPattern(options: readonly Option[]): RegExp {
  // only a flag without a value can be before another in one word
  const flags = options
    .filter((option) => {
      return option.type === 'boolean'
    })
    .map((option) => {
      return option.short ?? ''
    })
    .join('')
  return new RegExp(`^(?:--save-?[pP]reset(?=$|=)|-(?<flags>[${flags}]*)s)(?<rest>.*)$`, 's')
}

function readingOf(cmd: ICommand, textByName: Readonly<Record<string, string>>): PromptReading {
  const options = promptOptionsOf(cmd)
  return { options, presets: new Presets(textByName, options) }
}

// At the root of a git repository the search is relative when the config says
// so, unless it is said otherwise
function typedParser(config: Config, reading: PromptReading): (words: string[]) => SearchOptions {
  const isRelativeByDefault = config.relativeAtGitRoot && isGitRoot(process.cwd())
  return (words) => {
    const options = reading.presets.searchOptionsOf(words)
    return isRelativeByDefault ? { relative: true, ...options } : options
  }
}

// For the command line: presets stay as typed, and globs typed without an
// option go after `--filepath`, as the command line takes them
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
function commandLineWords(
  typedPresets: string[],
  opts: SearchOptions,
  { options, presets }: PromptReading
): string[] {
  return [...writeImplicitValues(presets.wordsOf(typedPresets), options), ...optionWordsOf(options, opts)]
}
