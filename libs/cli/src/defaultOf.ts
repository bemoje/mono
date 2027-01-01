import type { ICommand } from './types/ICommand'
import type { Option } from './types/Option'
import type { OptionDefault } from './types/OptionDefault'
import type { Options } from './types/Options'
import type { ValueSource } from './types/ValueSource'
import { addedTo } from './lib/internal/addedTo'
import { answerOf } from './lib/internal/answerOf'
import { getCommandAndAncestors } from './getCommandAndAncestors'

type Answer = { source: ValueSource; value: Options[string] }

/**
 * What an option of a command has when it is not typed: the answer of the first source that gives one, else the
 * default of the developer. A list that adds to its default has that and every answer, the developer's first, down to
 * a source that replaces the default.
 */
export function defaultOf(option: Option, cmd: ICommand): OptionDefault {
  const { answers, problem } = askSources(option, cmd)
  const values = answers.map(({ value }) => {
    return value
  })
  const [lowest] = answers
  const isReplaced = lowest && takesTheRestOf(lowest.source, option)
  return {
    value: merged(isReplaced ? values : [option.defaultValue, ...values]),
    sources: answers.map(({ source }) => {
      return source
    }),
    problem,
  }
}

// those of the root first, until one takes the place of all that is below it.
// The answers are the last asked first
function askSources(option: Option, cmd: ICommand): { answers: Answer[]; problem?: string } {
  const answers: Answer[] = []
  let problem: string | undefined
  for (const source of sourcesOf(cmd)) {
    const answer = answerOf(source, option, cmd)
    problem ??= answer.problem
    if (answer.value === undefined) {
      continue
    }
    answers.unshift({ source, value: answer.value })
    if (takesTheRestOf(source, option)) {
      break
    }
  }
  return { answers, problem }
}

function sourcesOf(cmd: ICommand): ValueSource[] {
  return getCommandAndAncestors(cmd)
    .reverse()
    .flatMap(({ valueSources }) => {
      return valueSources
    })
}

function takesTheRestOf({ replacesDefault }: ValueSource, { addsToDefault }: Option): boolean {
  return !addsToDefault || !!replacesDefault
}

// one alone is as it is
function merged(values: readonly Options[string][]): Options[string] {
  const present = values.filter((value) => {
    return value !== undefined
  })
  return present.length > 1 ? present.reduce<Options[string]>(addedTo, []) : present[0]
}
