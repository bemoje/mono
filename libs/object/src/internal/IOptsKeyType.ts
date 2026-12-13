/** The options that say which keys of an object are taken: strings, symbols or both, and which are ignored. */
export interface IOptsKeyType {
  ignore?: (string | symbol)[]
  ignoreSymbols?: boolean
  ignoreStrings?: boolean
}
