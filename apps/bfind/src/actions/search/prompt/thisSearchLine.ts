import type { Config } from '../../../config'
import type { GivenOption } from '@bemoje/cli/GivenOption'
import type { Option } from '@bemoje/cli/Option'
import { config as appConfig } from '../../../config'
import { joinWords } from '@bemoje/cli-config/joinWords'
import { optionValuesOf } from '@bemoje/cli/optionValuesOf'
import { resolveGivenOptions } from '@bemoje/cli/resolveGivenOptions'
import { uniq } from 'es-toolkit/array/uniq'
import { writeOptionWords } from '@bemoje/cli/writeOptionWords'

/**
 * The fewest words that search as those given do. What the presets hold is in them, so their names are not. But while
 * `--presets` has a default, which is read when a line names none, the names typed are written first, and the other
 * options as they are said after what the presets hold.
 */
export function thisSearchLine(given: readonly GivenOption[], config: Config, options: readonly Option[]): string {
  const presetsOption = options.find(isNamingPresets)
  const namedByDefault = presetsOption?.defaultValue as string[] | undefined
  const ofSearch = options.filter((option) => {
    return !isNamingPresets(option)
  })
  if (!presetsOption || !namedByDefault?.length) {
    return lineOf(appConfig.presets.expand(given, config), ofSearch)
  }
  const typedNames = uniq(
    given.flatMap(({ option, values }) => {
      return isNamingPresets(option) ? values : []
    })
  )
  const names = typedNames.length ? typedNames : namedByDefault
  const naming = { option: presetsOption, rawName: '--presets', isNegated: false, values: names }
  const ofPresets = optionValuesOf(appConfig.presets.expand([naming], config), { defaultsOf: ofSearch })
  const afterPresets = ofSearch.map((option) => {
    return { ...option, defaultValue: ofPresets[option.name] }
  })
  const line = lineOf(
    given.filter(({ option }) => {
      return !isNamingPresets(option)
    }),
    afterPresets
  )
  const named = typedNames.length ? joinWords(['--presets', ...typedNames]) : ''
  return [named, line].filter(Boolean).join(' ')
}

function lineOf(given: readonly GivenOption[], options: readonly Option[]): string {
  return joinWords(writeOptionWords(resolveGivenOptions(given, options), { longNames: true }))
}

function isNamingPresets({ long }: Option): boolean {
  return long === 'presets'
}
