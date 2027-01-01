import type { GivenOption } from '@bemoje/cli/GivenOption'

/** Whether the option given is the one that names presets. */
export function isNamingPresets({ option }: GivenOption): boolean {
  return option.long === 'presets'
}
