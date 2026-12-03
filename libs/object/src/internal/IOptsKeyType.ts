export interface IOptsKeyType {
  ignore?: (string | symbol)[]
  ignoreSymbols?: boolean
  ignoreStrings?: boolean
}
export interface IOptsStringKeys extends IOptsKeyType {
  ignore?: string[]
  ignoreSymbols: true
  ignoreStrings?: false
}
export interface IOptsSymbolKeys extends IOptsKeyType {
  ignore?: symbol[]
  ignoreSymbols?: false
  ignoreStrings: true
}
export interface IOptsStringAndSymbolKeys extends IOptsKeyType {
  ignore?: (string | symbol)[]
  ignoreSymbols?: false
  ignoreStrings?: false
}
