import type { ParsedOption } from '@bemoje/cli/ParsedOption'

/** Whether the option given is the one that names presets. */
export function isNamingPresets({ option }: ParsedOption): boolean {
  return option.long === 'presets'
}
