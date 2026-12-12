import type { ICommand } from '@bemoje/cli/ICommand'
import type { Option } from '@bemoje/cli/Option'
import { PATH_TERMS } from './prompt/parseSearchInput'
import { Presets } from './Presets'
import type { SearchOptions } from './SearchOptions'
import { configFile } from '../../config'
import { formatOptionsHelp } from './prompt/formatOptionsHelp'
import { getCommandOptions } from '@bemoje/cli/getCommandOptions'
import { interactiveSearch } from './prompt/interactiveSearch'
import { isOptionWord } from '../../util/isOptionWord'
import { parseSearchInput } from './prompt/parseSearchInput'
import { printSearch } from './printSearch'
import { readSearchHistory } from './prompt/searchHistory'
import { splitPositionals } from './prompt/splitAtOptions'
import { splitWords } from '../../util/splitWords'
import { writeImplicitValues } from './prompt/writeImplicitValues'

/** The options of `bfind files` that say how the search is started. The prompt does not read them. */
type StartOptions = { last?: boolean; noInteractive?: boolean }

const START_OPTION_NAMES: ReadonlySet<string> = new Set<keyof StartOptions>(['last', 'noInteractive'])

/** The start of a Windows path, as Git Bash makes of a word that starts with `/`: `C:/`. */
const WINDOWS_PATH = /^[A-Za-z]:\//

/** What the action of `bfind files` is given of its run: the command, its words as written and its options. */
type SearchRunContext = { cmd: ICommand; argv: string[]; opts: StartOptions }

/** How the prompt reads what is typed: with the options it reads, and the presets of the config. */
type PromptReading = { options: Option[]; presets: Presets }

/**
 * The action of `bfind files`: searches for what the command line asks for, in the prompt, which starts with it
 * typed, or at once with `--no-interactive`. What is typed in the prompt is read as the command line is. The presets
 * named on the command line are typed before the rest of it, and a preset typed in the prompt as `@name` is read in
 * place of its name.
 */
export async function startSearch(ctx: SearchRunContext): Promise<void> {
  const config = configFile.load()
  const options = promptOptionsOf(ctx.cmd)
  const reading: PromptReading = { options, presets: new Presets(config.presets, options) }
  reading.presets.assertValid()
  assertNoRegexMadePath(parseSearchInput(options, ctx.argv))
  const input = writtenForPrompt(ctx, reading)
  const parse = (words: string[]) => {
    return parseTyped(reading, words)
  }
  if (ctx.opts.noInteractive) {
    return await printSearch(config, parse(splitWords(input)))
  }
  // A space after it: the next word is typed at once
  const typed = input ? `${input} ` : ''
  return await interactiveSearch(config, typed, {
    parse,
    help: (width) => {
      return formatOptionsHelp(ctx.cmd, options, width)
    },
    commandLine: (words) => {
      return commandLineOf(reading, words)
    },
  })
}

/** What is typed in the prompt as the options of the search: the presets typed in it (`+docs`) read as their words. */
function parseTyped({ options, presets }: PromptReading, words: string[]): SearchOptions {
  const typed = presets.splitTyped(words)
  // The words of the presets start with an option, which ends the values of the option before them
  return parseSearchInput(options, [...typed.others, ...presets.wordsOf(typed.presets)])
}

/**
 * The words of the command line of `bfind files` that searches for what is typed: the presets typed in the prompt
 * as they are typed (`+docs`), and the globs typed without an option after `--filepath`, as the command line takes them.
 */
function commandLineOf({ options, presets }: PromptReading, words: string[]): string[] {
  const typed = presets.splitTyped(words)
  const { positionals: globs, rest } = splitPositionals(options, typed.others)
  // there is one: the prompt reads the words without an option as its values
  const pathOption = options.find((option) => {
    return option.name === PATH_TERMS
  })!
  const pathFlag = pathOption.short ? `-${pathOption.short}` : `--${pathOption.long}`
  return [...typed.presets, ...(globs.length ? [pathFlag, ...globs] : []), ...rest]
}

/**
 * Throws for a regex of the content that Git Bash made a Windows path, as it does with a word that starts with `/`:
 * `/usememo/i` becomes `C:/Program Files/Git/usememo/i`, and its backslashes slashes. `\/usememo/i` it leaves as it is.
 */
function assertNoRegexMadePath(options: SearchOptions): void {
  if (!process.env.MSYSTEM) {
    return
  }
  const madePath = options.text?.find((regex) => {
    return WINDOWS_PATH.test(regex)
  })
  if (madePath) {
    throw new Error(
      `Git Bash made a regex a path: ${madePath}. Write a backslash before it, as in '\\/usememo/i', which it leaves as it is.`
    )
  }
}

/** The options that the prompt reads too: those of the command itself that do not say how the search is started. */
function promptOptionsOf(cmd: ICommand): Option[] {
  return cmd.options.filter((option) => {
    return !option.builtin && !START_OPTION_NAMES.has(option.name)
  })
}

/**
 * The command line as what is typed in the prompt: after what was searched last, with `--last`, then the words of
 * the presets it names, then the rest of it, without the options that the prompt does not read, as `--debug` of bfind
 * itself.
 */
function writtenForPrompt({ cmd, argv, opts }: SearchRunContext, { options, presets }: PromptReading): string {
  const commandOptions = getCommandOptions(cmd)
  const otherOptions = commandOptions.filter((option) => {
    return !options.includes(option)
  })
  const isOfPrompt = (word: string) => {
    return !otherOptions.some((option) => {
      return isOptionWord(word, option)
    })
  }
  // The presets are the words of the command line that are no option nor the value of one
  const { positionals: typedPresets, rest } = splitPositionals(commandOptions, argv)
  const searchedLast = opts.last ? readSearchHistory().at(-1) : undefined
  const words = writeImplicitValues([...presets.wordsOf(typedPresets), ...rest.filter(isOfPrompt)], options)
  return [searchedLast, ...words].filter(Boolean).join(' ')
}
