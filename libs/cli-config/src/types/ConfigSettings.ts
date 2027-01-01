import type { ConfigStore } from '@bemoje/config/ConfigStore'
import type { DefaultValues } from '../internal/DefaultValues'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { TProperties } from '@sinclair/typebox'

/** What an app says of its config. */
export type ConfigSettings = {
  /** the config file */
  filepath: string
  /** where copies of earlier configs are kept, and how many */
  history: { dirpath: string; max?: number }
  /** the config may set the default of any configurable option */
  defaults?: boolean
  /** wraps how the file is kept */
  store?: (kept: ConfigStore<object>) => ConfigStore<object>
  /** makes what a config of an earlier shape says into the shape of now. It runs while the config loads */
  upgrade?: (content: unknown, app: { cli: ICommand }) => unknown
  /** what is wrong with a config that the schema allows, each with where it is: `'defaults/app search/dirs: ...'` */
  check?: (config: { defaults?: DefaultValues }, app: { cli: ICommand }) => string[]
  /** the app's own, each with its default: for what the config holds that is no option of a command */
  settings?: TProperties
}
