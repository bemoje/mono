import type { GivenOption } from '@bemoje/cli/GivenOption'
import type { Option } from '@bemoje/cli/Option'
import type { Options } from '@bemoje/cli/Options'
import type { ICommand } from '@bemoje/cli/ICommand'
import { defaultOf } from '@bemoje/cli/defaultOf'
import type { PresetsOfLines } from '@bemoje/cli-config/PresetsOfLines'
import { isEqual } from 'es-toolkit/predicate/isEqual'
import { joinWords } from '@bemoje/cli-config/joinWords'
import { optionValuesOf } from '@bemoje/cli/optionValuesOf'
import { resolveGivenOptions } from '@bemoje/cli/resolveGivenOptions'
import { writeOptionWords } from '@bemoje/cli/writeOptionWords'

/**
 * The fewest words that search as those given do. What the presets hold is in them, so their names are not. But while
 * `--presets` has a default, which is read when a line names none, the names typed stay, where they are among the
 * lists, and the other options come after them.
 */
export function thisSearchLine(
  given: readonly GivenOption[],
  settings: { cmd: ICommand; presets: PresetsOfLines; options: readonly Option[] }
): string {
  const {
    cmd,
    presets: { expand },
  } = settings
  // the globs without an option too, which the prompt has no option for, also
  // those of a preset
  const argument = expand(given).find(({ option }) => {
    return option.isArgument
  })?.option
  const options = argument ? [argument, ...settings.options] : settings.options
  const presetsOption = options.find(isNamingPresets)
  const namedByDefault = presetsOption && (defaultOf(presetsOption, cmd).value as string[] | undefined)
  if (!presetsOption || !namedByDefault?.length) {
    const ofSearch = options.filter((option) => {
      return !isNamingPresets(option)
    })
    return lineOf(resolveGivenOptions(expand(given), ofSearch, valuesNotTyped(ofSearch, cmd)))
  }
  const naming = { option: presetsOption, rawName: '--presets', isNegated: false, values: namedByDefault }
  const expandAfterDefault = (entries: readonly GivenOption[]) => {
    return expand(entries.some(isNaming) ? entries : [naming, ...entries])
  }
  const lists = fewestLists(
    given.filter(({ option }) => {
      return option.variadic
    }),
    options
  )
  const single = options.filter(({ variadic }) => {
    return !variadic
  })
  const ofLists = { ...valuesNotTyped(single, cmd), ...optionValuesOf(expandAfterDefault(lists)) }
  return lineOf([...lists, ...changesAfter(ofLists, expandAfterDefault(given), single)])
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
function fewestLists(lists: readonly GivenOption[], options: readonly Option[]): GivenOption[] {
  const parts: GivenOption[][] = [[]]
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
function changesAfter(values: Options, given: readonly GivenOption[], options: readonly Option[]): GivenOption[] {
  const ends = optionValuesOf(given)
  return resolveGivenOptions(given, options, values).filter(({ option }) => {
    return !isEqual(ends[option.name], values[option.name])
  })
}

function lineOf(given: readonly GivenOption[]): string {
  return joinWords(writeOptionWords(given, { longNames: true }))
}

function isNaming({ option }: GivenOption): boolean {
  return isNamingPresets(option)
}

function isNamingPresets({ long }: Option): boolean {
  return long === 'presets'
}
