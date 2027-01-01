import type { KeptPresets } from './KeptPresets'

/** What the presets are read by: the command that took them, what the app hints, and the line of each by its name. */
export type PresetsByLines = Pick<KeptPresets, 'command' | 'hintFor'> & {
  lines: Readonly<Record<string, string>>
}
