import type { IOptsStringAndSymbolKeys } from '../internal/IOptsStringAndSymbolKeys'
import type { IOptsStringKeys } from '../internal/IOptsStringKeys'
import type { IOptsSymbolKeys } from '../internal/IOptsSymbolKeys'

/**
 * The variants of the options that choose keys by type: strings, symbols, or both.
 */
export type OptsKeyTypeVariants = IOptsStringKeys | IOptsSymbolKeys | IOptsStringAndSymbolKeys
