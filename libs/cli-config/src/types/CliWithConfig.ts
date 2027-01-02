import type { ConfigApi } from './ConfigApi'
import type { ICommand } from '@bemoje/cli/ICommand'

/** The root command of a CLI that took the config. */
export type CliWithConfig = ICommand & { readonly plugins: { readonly config: ConfigApi } }
