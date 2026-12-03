import type { IOptsStringAndSymbolKeys } from '../internal/IOptsKeyType'
import type { IOptsStringKeys } from '../internal/IOptsKeyType'
import type { IOptsSymbolKeys } from '../internal/IOptsKeyType'

/**
 * The variants of the options that choose keys by type: strings, symbols, or both.
 */
export type OptsKeyTypeVariants = IOptsStringKeys | IOptsSymbolKeys | IOptsStringAndSymbolKeys
