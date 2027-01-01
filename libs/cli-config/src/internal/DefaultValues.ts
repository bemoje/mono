import type { Option } from '@bemoje/cli/Option'

/** The defaults that a config sets: by command, the value of each option that is set, by its name. */
export type DefaultValues = Record<string, Record<string, NonNullable<Option['defaultValue']>>>
