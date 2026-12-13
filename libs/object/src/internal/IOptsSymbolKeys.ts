import type { IOptsKeyType } from './IOptsKeyType'

/** The options that take the symbol keys only. */
export interface IOptsSymbolKeys extends IOptsKeyType {
  ignore?: symbol[]
  ignoreSymbols?: false
  ignoreStrings: true
}
