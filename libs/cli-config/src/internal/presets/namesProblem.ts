import type { GivenOption } from '@bemoje/cli/GivenOption'
import { readOptions } from '@bemoje/cli/readOptions'
import { writeOptionWords } from '@bemoje/cli/writeOptionWords'

/**
 * What is wrong with the names of presets that are given, if any is no preset: said as the command line says it of a
 * value that is none of the choices, so that it reads the same wherever the words are read.
 */
export function namesProblem(named: GivenOption, names: readonly string[]): string | undefined {
  const unknown = named.values.find((name) => {
    return !names.includes(name)
  })
  if (unknown === undefined) {
    return undefined
  }
  const choices = names.length ? [...names] : undefined
  const option = { ...named.option, choices, routeArgumentsHere: false }
  const [error] = readOptions(writeOptionWords([named]), [option]).errors
  // without a preset there are no choices
  return error?.message ?? `There is no preset ${unknown}: the config has none.`
}
