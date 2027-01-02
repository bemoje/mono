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
 * What an option of a command has when it is not typed: the answer of the first source that gives one, else the
 * default of the developer, as it holds on the command. A list that adds to its default has that and every answer, the
 * developer's first, down to a source that replaces the default.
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
    // what nothing is added to is as it is
    value: isAdded ? applied.reduce<Options[string]>(addedTo, []) : applied[0],
    sources: answers.map(({ source }) => {
      return source
    }),
    error,
  }
}

// those of the root first, until one takes the place of all that is below it.
// The answers are the last asked first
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
