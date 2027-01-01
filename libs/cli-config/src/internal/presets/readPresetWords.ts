import type { GivenOption } from '@bemoje/cli/GivenOption'
import type { Option } from '@bemoje/cli/Option'
import type { PresetsSettings } from '../../types/PresetsSettings'
import { lineOptionsOf } from './lineOptionsOf'
import { namesProblem } from './namesProblem'
import { readOptions } from '@bemoje/cli/readOptions'

/**
 * Reads the words of a preset, which the message calls `preset`. Throws for a word that is no option it may hold nor
 * the value of one, and for a name that is none of `names`.
 */
export function readPresetWords(
  preset: string,
  words: readonly string[],
  {
    options,
    hintFor,
  }: Pick<PresetsSettings, 'hintFor'> & {
    /** those that a preset may hold: what they say of routing arguments is ignored */
    options: readonly Option[]
  },
  names: readonly string[]
): GivenOption[] {
  const fail = (problem: string, word?: string): never => {
    const hint = word === undefined ? undefined : hintFor?.(word)
    throw new Error([`${preset} ${problem}`, ...(hint ? [hint] : [])].join('\n'))
  }
  const { given, unroutedArguments, errors } = readOptions(words, lineOptionsOf(options))
  const [error] = errors
  if (error) {
    fail(`cannot be read: ${error.message}`, error.word)
  }
  const [argument] = unroutedArguments
  if (argument !== undefined) {
    fail(`has ${argument}, which is no option nor the value of one.`, argument)
  }
  for (const entry of given) {
    const problem = entry.option.long === 'presets' ? namesProblem(entry, names) : undefined
    if (problem) {
      fail(`cannot be read: ${problem}`)
    }
  }
  return given
}
