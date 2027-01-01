import type { ExtendAddOptionOptionsBase } from '../lib/internal/ExtendAddOptionOptionsBase'
import type { Option } from './Option'

/** Optional option accepting variadic values with defaults. Usage: `-e, --exclude [patterns...]` */
export type OptionalVariadicOptionOptions = ExtendAddOptionOptionsBase<
  Pick<Option, 'normalizeValue'> & {
    defaultValue?: string[]
    defaultValueDescription?: string
    /**
     * a word that is no option nor the value of one is a value of this option. Its command then takes no arguments, and
     * no other option of it takes bare words.
     */
    takesBareWords?: boolean
  }
>
