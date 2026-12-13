import type { IOptsKeyType } from './IOptsKeyType'

/** The options that take both the string and the symbol keys. */
export interface IOptsStringAndSymbolKeys extends IOptsKeyType {
  ignore?: (string | symbol)[]
  ignoreSymbols?: false
  ignoreStrings?: false
}
