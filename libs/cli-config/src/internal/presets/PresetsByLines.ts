import type { ICommand } from '@bemoje/cli/ICommand'
import type { PresetsSettings } from '../../types/PresetsSettings'

/** What presets are read by: the command that has them, what the app hints, and the line of each by its name. */
export type PresetsByLines = Pick<PresetsSettings, 'hintFor'> & {
  command: ICommand
  lines: Readonly<Record<string, string>>
}
