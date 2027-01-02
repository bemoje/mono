import type { ConfigMistake } from '../../types/ConfigMistake'
import type { ConfigState } from '../file/ConfigState'

/**
 * Finds the command that a mistake belongs to, and gives the key of that command in the config, such as `'app search'`.
 * It is undefined for a mistake that is not in the section of a command that exists.
 */
export function commandKeyOf(
  { place: [setting, key] }: ConfigMistake,
  { commandsAcceptingPresets, ready }: ConfigState
): string | undefined {
  const sections = { defaults: ready?.commands, presets: commandsAcceptingPresets }
  return Object.hasOwn(sections, setting) && sections[setting as keyof typeof sections]?.has(key) ? key : undefined
}
