import type { OptsKeyTypeVariants } from './OptsKeyTypeVariants'
import type { OptsKeysVariants } from './OptsKeysVariants'

/**
 * Options for getting the keys of an object: by enumerability and by key type.
 */
export type GetKeysOptions<K extends OptsKeysVariants, KT extends OptsKeyTypeVariants> = K & KT
