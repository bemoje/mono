import type { ConfigApi } from './ConfigApi'
import type { ConfigSettings } from './ConfigSettings'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { config } from '../config'

/**
 * The root command of an app that uses the `config` plugin. The functions that an app passes in its
 * {@link ConfigSettings}, to upgrade a config or to check it, get it in their second parameter.
 */
export type CliWithConfig = ICommand & { readonly plugins: { readonly config: ConfigApi } }
