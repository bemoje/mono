import type { ConfigMistake } from '../../types/ConfigMistake'
import type { ConfigState } from '../file/ConfigState'

/** The key of the command whose part of the defaults or of the presets the mistake is in, if it is in one. */
export function commandKeyOf(
  { place: [setting, key] }: ConfigMistake,
  { commandsAcceptingPresets, ready }: ConfigState
): string | undefined {
  const sections = { defaults: ready?.commands, presets: commandsAcceptingPresets }
  return Object.hasOwn(sections, setting) && sections[setting as keyof typeof sections]?.has(key) ? key : undefined
}
