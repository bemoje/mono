import type { ICommand } from './types/ICommand'
import type { Option } from './types/Option'
import type { OptionDefault } from './types/OptionDefault'
import type { Options } from './types/Options'
import type { ValueSource } from './types/ValueSource'
import { addedTo } from './internal/values/addedTo'
import { answerOf } from './internal/values/answerOf'
import { applyOverrides } from './internal/options/applyOverrides'
import { collectFromRoot } from './internal/commands/collectFromRoot'

type Answer = { source: ValueSource; value: Options[string] }

/**
 * Get the value that an option has on a command when the user does not type it: the value of a value source, or else
 * the default of the option. The result also says which sources the value is from.
 *
 * The sources of the root are asked first, and the first source that has a value wins. A list that adds to its default
 * has the values of the default and of every source, until a source says that its value replaces the rest.
 *
 * Nothing is thrown for a value that cannot be used, such as one that is not among the choices. The
 * {@link OptionDefault} then says why.
 */
export function defaultOf(asked: Option, cmd: ICommand): OptionDefault {
  const option = applyOverrides(asked, cmd)
  const { answers, error } = askSources(option, cmd)
  const values = answers.map(({ value }) => {
    return value
  })
  const [lowest] = answers
  const isReplaced = lowest && replacesRest(lowest.source, option)
  const applied = isReplaced ? values : [option.defaultValue, ...values]
  const isAdded = answers.some(({ source }) => {
    return !replacesRest(source, option)
  })
  return {
    // a list that nothing is added to stays as it is, also with a value twice
    value: isAdded ? applied.reduce<Options[string]>(addedTo, []) : applied[0],
    sources: answers.map(({ source }) => {
      return source
    }),
    error,
  }
}

// This asks the sources of the root first, and stops at a value that replaces
// the rest. The source that was asked last comes first in the answers
function askSources(option: Option, cmd: ICommand): { answers: Answer[]; error?: string } {
  const answers: Answer[] = []
  let error: string | undefined
  const sources = collectFromRoot(cmd, ({ valueSources }) => {
    return valueSources
  })
  for (const source of sources) {
    const answer = answerOf(source, option, cmd)
    error ??= answer.error
    if (answer.value === undefined) {
      continue
    }
    answers.unshift({ source, value: answer.value })
    if (replacesRest(source, option)) {
      break
    }
  }
  return { answers, error }
}

function replacesRest({ replacesDefault }: ValueSource, { addsToDefault }: Option): boolean {
  return !addsToDefault || !!replacesDefault
}
