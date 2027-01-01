import type { ConfigMistake } from '../../types/ConfigMistake'
import type { ConfigState } from '../file/ConfigState'

/** The key of the command whose part of the defaults or of the presets the mistake is in, if it is in one. */
export function commandKeyOf(
  { place: [setting, key] }: ConfigMistake,
  { presetTakers, completed }: ConfigState
): string | undefined {
  const parts = { defaults: completed?.commands, presets: presetTakers }
  return Object.hasOwn(parts, setting) && parts[setting as keyof typeof parts]?.has(key) ? key : undefined
}
