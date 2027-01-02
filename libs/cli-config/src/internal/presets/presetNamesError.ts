import type { ParsedOption } from '@bemoje/cli/ParsedOption'
import { parseOptions } from '@bemoje/cli/parseOptions'
import { toArgv } from '@bemoje/cli/toArgv'

/**
 * Says what is wrong with the names that `--presets` has, when one of them is no preset. The message is the message of
 * the command line for a value that is not among the choices, so it is the same for a typed name and for a name in a
 * preset.
 */
export function presetNamesError(named: ParsedOption, names: readonly string[]): string | undefined {
  const unknown = named.values.find((name) => {
    return !names.includes(name)
  })
  if (unknown === undefined) {
    return undefined
  }
  const choices = names.length ? [...names] : undefined
  const option = { ...named.option, choices }
  const [error] = parseOptions(toArgv({ options: [named], args: [] }), [option]).errors
  // when there is no preset, there are no choices, and then parsing finds no
  // error
  return error?.message ?? `There is no preset ${unknown}: the config has none.`
}
