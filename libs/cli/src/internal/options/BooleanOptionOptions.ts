import type { ExtendAddOptionOptionsBase } from './ExtendAddOptionOptionsBase'
import type { PluginApis } from '../../types/PluginApis'

/** Boolean flag option. Usage: `-v, --verbose` */
export type BooleanOptionOptions<P extends PluginApis = {}> = ExtendAddOptionOptionsBase<
  {
    defaultValue?: boolean
    defaultValueDescription?: string
  },
  P
>
