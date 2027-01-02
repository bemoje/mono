import type { ParsedOption } from '@bemoje/cli/ParsedOption'

/** Whether a parsed option is `--presets`, whose values are the names of presets. */
export function isNamingPresets({ option }: ParsedOption): boolean {
  return option.long === 'presets'
}
