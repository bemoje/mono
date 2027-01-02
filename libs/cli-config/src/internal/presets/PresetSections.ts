/**
 * The presets in a config. Under the key of each command, such as `'app search'`, it has the line of each preset, by
 * the name of the preset.
 */
export type PresetSections = Record<string, Record<string, string>>
