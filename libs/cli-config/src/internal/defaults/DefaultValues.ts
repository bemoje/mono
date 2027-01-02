import type { Option } from '@bemoje/cli/Option'

/**
 * The defaults that a config sets. Under the key of each command, such as `'app search'`, it has the value of each
 * option, by the name of the option.
 */
export type DefaultValues = Record<string, Record<string, NonNullable<Option['defaultValue']>>>
