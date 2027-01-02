import type { ICommand } from '@bemoje/cli/ICommand'
import type { Option } from '@bemoje/cli/Option'
import type { ParsedInput } from '@bemoje/cli/ParsedInput'
import { hintForRemoved } from '../removedOptions'
import { parseOptions } from '@bemoje/cli/parseOptions'
import { splitWords } from '@bemoje/cli-config/splitWords'

/**
 * The globs without an option and the options given in a line typed in the prompt of a search, where an option is only a word of its
 * own or one with its value. Throws for a quote that is not closed, for an option that is wrong and for one that is
 * gone, saying what to write.
 */
export function readSearchLine(
  line: string,
  { cmd, options }: { cmd: ICommand; options: readonly Option[] }
): ParsedInput {
  // those that are gone too, or a list would take one for a value
  const gone = cmd.options.filter(({ long }) => {
    return hintForRemoved(`--${long}`) !== undefined
  })
  const {
    options: parsed,
    args,
    errors,
  } = parseOptions(splitWords(line), [...options, ...gone], { wholeFlags: true })
  const problems = [
    ...errors.map(({ message }) => {
      return message
    }),
    ...parsed.flatMap(({ rawName }) => {
      return hintForRemoved(rawName) ?? []
    }),
    ...args.flatMap(hintsOfOption),
  ]
  if (problems.length) {
    throw new Error(problems.join('\n'))
  }
  return { options: parsed, args }
}

// a word that is no option here, which one that is gone is
function hintsOfOption(word: string): string[] {
  const [flag] = word.split('=')
  const hint = flag.startsWith('-') ? hintForRemoved(flag) : undefined
  return hint ? [hint] : []
}
