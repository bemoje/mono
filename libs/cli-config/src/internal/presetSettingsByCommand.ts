import type { ICommand } from '@bemoje/cli/ICommand'
import type { PresetsSettings } from '../types/PresetsSettings'

/** What the app says of the presets of each command that took them. */
export const presetSettingsByCommand: WeakMap<ICommand, PresetsSettings> = new WeakMap()
