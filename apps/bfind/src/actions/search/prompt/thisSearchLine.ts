import type { ParsedInput } from '@bemoje/cli/ParsedInput'
import type { ParsedOption } from '@bemoje/cli/ParsedOption'
import type { Option } from '@bemoje/cli/Option'
import type { Options } from '@bemoje/cli/Options'
import type { ICommand } from '@bemoje/cli/ICommand'
import { defaultOf } from '@bemoje/cli/defaultOf'
import type { PresetsOfLines } from '@bemoje/cli-config/PresetsOfLines'
import { isEqual } from 'es-toolkit/predicate/isEqual'
import { joinWords } from '@bemoje/cli-config/joinWords'
import { optionValuesOf } from '@bemoje/cli/optionValuesOf'
import { resolveGivenOptions } from '@bemoje/cli/resolveGivenOptions'
import { uniq } from 'es-toolkit/array/uniq'
import { writeOptionWords } from '@bemoje/cli/writeOptionWords'

/**
 * The fewest words that search as those given do. What the presets hold is in them, so their names are not. But while
 * `--presets` has a default, which is read when a line names none, the names typed stay, where they are among the
 * lists, and the other options come after them.
 */
export function thisSearchLine(
  input: ParsedInput,
  { cmd, presets: { expand }, options }: { cmd: ICommand; presets: PresetsOfLines; options: readonly Option[] }
): string {
  // first, as it says which default of `--presets` cannot be read
  const expanded = expand(input)
  const presetsOption = options.find(isNamingPresets)
  const namedByDefault = presetsOption && (defaultOf(presetsOption, cmd).value as string[] | undefined)
  if (!presetsOption || !namedByDefault?.length) {
    const ofSearch = options.filter((option) => {
      return !isNamingPresets(option)
    })
    return lineOf({
      options: resolveGivenOptions(expanded.options, ofSearch, valuesNotTyped(ofSearch, cmd)),
      args: uniq(expanded.args),
    })
  }
  const naming = { option: presetsOption, rawName: '--presets', isNegated: false, values: namedByDefault }
  const expandAfterDefault = (entries: readonly ParsedOption[]) => {
    return expand({ options: entries.some(isNaming) ? entries : [naming, ...entries], args: [] }).options
  }
  const lists = fewestLists(
    input.options.filter(({ option }) => {
      return option.variadic
    }),
    options
  )
  const single = options.filter(({ variadic }) => {
    return !variadic
  })
  const ofLists = { ...valuesNotTyped(single, cmd), ...optionValuesOf(expandAfterDefault(lists)) }
  return lineOf({
    options: [...lists, ...changesAfter(ofLists, expandAfterDefault(input.options), single)],
    args: uniq(input.args),
  })
}

// Of each option when nothing is typed. One that cannot be used, as by a wrong
// variable, is on and like no value that is typed: what is typed in its place
// stays in the line
function valuesNotTyped(options: readonly Option[], cmd: ICommand): Options {
  return Object.fromEntries(
    options.map((option) => {
      const { value, problem } = defaultOf(option, cmd)
      return [option.name, problem ?? value]
    })
  )
}

// The presets that are named in a row are named at once. A list before one
// stays before it: the first regex is the one that is placed
function fewestLists(lists: readonly ParsedOption[], options: readonly Option[]): ParsedOption[] {
  const parts: ParsedOption[][] = [[]]
  for (const [i, entry] of lists.entries()) {
    if (i && isNaming(entry) && !isNaming(lists[i - 1])) {
      parts.push([])
    }
    parts.at(-1)!.push(entry)
  }
  const presetsFirst = [...options].sort((a, b) => {
    return Number(isNamingPresets(b)) - Number(isNamingPresets(a))
  })
  return parts.flatMap((part) => {
    return resolveGivenOptions(part, presetsFirst, {})
  })
}

// What those given say other than the values, which hold without them
function changesAfter(
  values: Options,
  given: readonly ParsedOption[],
  options: readonly Option[]
): ParsedOption[] {
  const ends = optionValuesOf(given)
  return resolveGivenOptions(given, options, values).filter(({ option }) => {
    return !isEqual(ends[option.name], values[option.name])
  })
}

function lineOf(input: ParsedInput): string {
  return joinWords(writeOptionWords(input, { longNames: true }))
}

function isNaming({ option }: ParsedOption): boolean {
  return isNamingPresets(option)
}

function isNamingPresets({ long }: Option): boolean {
  return long === 'presets'
}
