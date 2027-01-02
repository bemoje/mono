import type { ConfigApi } from './ConfigApi'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { config } from '../config'

/**
 * The root command of an app that uses the `config` plugin. The functions of the app that move or check a config get
 * it.
 */
export type CliWithConfig = ICommand & { readonly plugins: { readonly config: ConfigApi } }
