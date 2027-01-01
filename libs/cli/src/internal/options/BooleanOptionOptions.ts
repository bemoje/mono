import type { ExtendAddOptionOptionsBase } from './ExtendAddOptionOptionsBase'
import type { Plugins } from '../../types/Plugins'

/** Boolean flag option. Usage: `-v, --verbose` */
export type BooleanOptionOptions<P extends Plugins = {}> = ExtendAddOptionOptionsBase<
  {
    defaultValue?: boolean
    defaultValueDescription?: string
  },
  P
>
