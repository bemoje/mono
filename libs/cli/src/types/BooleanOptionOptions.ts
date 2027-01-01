import type { ExtendAddOptionOptionsBase } from '../lib/internal/ExtendAddOptionOptionsBase'
import type { Plugins } from './Plugins'

/** Boolean flag option. Usage: `-v, --verbose` */
export type BooleanOptionOptions<P extends Plugins = {}> = ExtendAddOptionOptionsBase<
  {
    defaultValue?: boolean
    defaultValueDescription?: string
  },
  P
>
