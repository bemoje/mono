import type { IOptsKeyType } from './IOptsKeyType'

/** The options that take the string keys only. */
export interface IOptsStringKeys extends IOptsKeyType {
  ignore?: string[]
  ignoreSymbols: true
  ignoreStrings?: false
}
