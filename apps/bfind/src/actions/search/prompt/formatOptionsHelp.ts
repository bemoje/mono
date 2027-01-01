import { Help } from '@bemoje/cli/Help'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { Option } from '@bemoje/cli/Option'
import colors from 'ansi-colors'

type HelpLayout = {
  width: number
  /** the shortest line of the search as it is typed, listed first unless empty */
  thisSearch?: string
  /** the line of the default preset, listed before the options unless empty */
  defaultPreset?: string
  /** the line of each preset by its name, listed after the options */
  presets?: Readonly<Record<string, string>>
}

// A narrower column than this is left to the terminal to wrap
const MIN_WIDTH_TO_WRAP = 20

/**
 * The `options`, each with its description, as the help of `cmd` lists them, and then the presets, each with its name
 * and its words, all wrapped to the width in one column. The option that names presets has its description, not the
 * names. The line of this search, if there is one, comes first.
 */
export function formatOptionsHelp(
  cmd: ICommand,
  options: readonly Option[],
  { width, thisSearch, defaultPreset, presets = {} }: HelpLayout
): string {
  const help = new Help(cmd)
  help.helpWidth = width
  help.minWidthToWrap = MIN_WIDTH_TO_WRAP
  const ofThisSearch = thisSearch ? [['This search', thisSearch]] : []
  const byDefault = defaultPreset
    ? [['defaultPreset', `In every search: ${defaultPreset} (bfind presets default)`]]
    : []
  const items = [
    ...ofThisSearch,
    ...byDefault,
    ...options.map((option) => {
      return [help.optionTerm(option, options), help.optionDescription(withoutPresetNames(option))]
    }),
  ]
  const names = Object.keys(presets)
  const termWidth = Math.max(
    ...names.map((name) => {
      return name.length
    }),
    ...items.map(([term]) => {
      return term.length
    })
  )
  return [
    ...items.map(([term, description]) => {
      return help.formatItem(term, termWidth, description)
    }),
    ...names.map((name) => {
      return help.formatItem(name, termWidth, presets[name]).replace(name, atFullStrength)
    }),
  ].join('\n')
}

// The names are listed below, with what they hold
function withoutPresetNames(option: Option): Option {
  return option.name === 'presets' ? { ...option, choices: undefined } : option
}

// Normal intensity and magenta, as one code: the prompt dims its footer, where
// this shows, and puts the dim back after a code that only ends it
const FULL_STRENGTH_MAGENTA = '\u001B[22;35m'

// A name is what is to be remembered
function atFullStrength(name: string): string {
  return colors.enabled ? FULL_STRENGTH_MAGENTA + name + colors.styles.magenta.close : name
}
