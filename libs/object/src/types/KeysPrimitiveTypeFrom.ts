import type { IOptsStringKeys } from '../internal/IOptsStringKeys'
import type { IOptsSymbolKeys } from '../internal/IOptsSymbolKeys'
import type { OptsKeyTypeVariants } from './OptsKeyTypeVariants'

/**
 * The primitive type of the keys that the given key type options select: string, symbol, or both.
 */
export type KeysPrimitiveTypeFrom<P extends OptsKeyTypeVariants> = P extends IOptsStringKeys
  ? string
  : P extends IOptsSymbolKeys
    ? symbol
    : string | symbol
