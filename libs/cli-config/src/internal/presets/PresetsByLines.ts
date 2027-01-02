import type { ICommand } from '@bemoje/cli/ICommand'
import type { PresetsSettings } from '../../types/PresetsSettings'

/**
 * What it takes to parse the presets of a command: the command, the line of each preset by its name, and the function
 * of the app that gives a hint for an error.
 */
export type PresetsByLines = Pick<PresetsSettings, 'hintFor'> & {
  command: ICommand
  lines: Readonly<Record<string, string>>
}
