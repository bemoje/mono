import type { CliWithConfig } from './CliWithConfig'
import type { ConfigMistake } from './ConfigMistake'
import type { ConfigStore } from '@bemoje/config/ConfigStore'
import type { DefaultValues } from '../internal/defaults/DefaultValues'
import type { PresetsSettings } from './PresetsSettings'
import type { ICommand } from '@bemoje/cli/ICommand'

/** What an app says of its config. */
export type ConfigSettings = {
  /** the config file */
  filepath: string
  /** where copies of earlier configs are kept, and how many */
  history: { dirpath: string; max?: number }
  /** the config may set the default of any configurable option */
  defaults?: boolean
  /** the commands take presets of the config: `true`, or what the app says of them */
  presets?: true | PresetsSettings
  /** wraps how the file is kept */
  store?: (store: ConfigStore<object>) => ConfigStore<object>
  /** whether the action of a run only prints help, for which nothing is written */
  isHelpOnly?: (run: {
    cmd: ICommand
    argv: readonly string[]
    opts: Readonly<Record<string, unknown>>
  }) => boolean
  /** makes what a config of an earlier shape says into the shape of now. It runs while the config loads */
  upgrade?: (content: unknown, app: { cli: CliWithConfig }) => unknown
  /** what is wrong with what the schema allows. It is handed only what has no mistake yet */
  check?: (config: { defaults?: DefaultValues }, app: { cli: CliWithConfig }) => ConfigMistake[]
}
