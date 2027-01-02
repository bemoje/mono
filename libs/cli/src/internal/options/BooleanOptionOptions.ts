import type { ExtendAddOptionOptionsBase } from './ExtendAddOptionOptionsBase'
import type { PluginApis } from '../../types/PluginApis'

/** What can be set for a flag, which is declared as `-v, --verbose`. */
export type BooleanOptionOptions<P extends PluginApis = {}> = ExtendAddOptionOptionsBase<
  {
    /** The value when the flag is not typed and no value source has one. With `true`, `--no-verbose` turns it off. */
    defaultValue?: boolean
    /** What the help shows in place of the default value. */
    defaultValueDescription?: string
  },
  P
>
