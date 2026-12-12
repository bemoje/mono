import type { ICommand } from '@bemoje/cli/ICommand'
import type { Option } from '@bemoje/cli/Option'
import { configFile } from '../../config'
import { formatOptionsHelp } from './prompt/formatOptionsHelp'
import { getCommandOptions } from '@bemoje/cli/getCommandOptions'
import { interactiveSearch } from './prompt/interactiveSearch'
import { isOptionWord } from '../../util/isOptionWord'
import { parseSearchInput } from './prompt/parseSearchInput'
import { printSearch } from './printSearch'
import { readSearchHistory } from './prompt/searchHistory'
import { splitWords } from '../../util/splitWords'
import { writeImplicitValues } from './prompt/writeImplicitValues'

/** The options of `bfind search` that say how the search is started. The prompt does not read them. */
type StartOptions = { last?: boolean; noInteractive?: boolean }

const START_OPTION_NAMES: ReadonlySet<string> = new Set<keyof StartOptions>(['last', 'noInteractive'])

/** What the action of `bfind search` is given of its run: the command, its words as written and its options. */
type SearchRun = { cmd: ICommand; argv: string[]; opts: StartOptions }

/**
 * The action of `bfind search`: searches for what the command line asks for, in the prompt, which starts with it
 * typed, or at once with `--no-interactive`. What is typed in the prompt is read as the command line is.
 */
export async function startSearch(run: SearchRun): Promise<void> {
  const promptOptions = promptOptionsOf(run.cmd)
  const input = writtenForPrompt(run, promptOptions)
  const config = configFile.load()
  if (run.opts.noInteractive) {
    return await printSearch(config, parseSearchInput(promptOptions, splitWords(input)))
  }
  // A space after it: the next word is typed at once
  const typed = input ? `${input} ` : ''
  await interactiveSearch(config, typed, {
    parse: (words) => {
      return parseSearchInput(promptOptions, words)
    },
    help: (width) => {
      return formatOptionsHelp(run.cmd, promptOptions, width)
    },
  })
}

/** The options that the prompt reads too: those of the command itself that do not say how the search is started. */
function promptOptionsOf(cmd: ICommand): Option[] {
  return cmd.options.filter((option) => {
    return !option.builtin && !START_OPTION_NAMES.has(option.name)
  })
}

/**
 * The command line as what is typed in the prompt: after what was searched last, with `--last`, and without the
 * options that the prompt does not read, as `--debug` of bfind itself.
 */
function writtenForPrompt({ cmd, argv, opts }: SearchRun, promptOptions: Option[]): string {
  const otherOptions = getCommandOptions(cmd).filter((option) => {
    return !promptOptions.includes(option)
  })
  const isOfPrompt = (word: string) => {
    return !otherOptions.some((option) => {
      return isOptionWord(word, option)
    })
  }
  const searchedLast = opts.last ? readSearchHistory().at(-1) : undefined
  const words = writeImplicitValues(argv.filter(isOfPrompt), promptOptions)
  return [searchedLast, ...words].filter(Boolean).join(' ')
}
