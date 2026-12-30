/** Which of the property keys of an object are given. */
export type PropertyKeysOptions = {
  /** Only string keys or only symbol keys; both when left out. */
  type?: 'string' | 'symbol'
  /** Only enumerable keys (`true`) or only those that are not (`false`); both when left out. */
  enumerable?: boolean
  /** Also the keys of every prototype, the nearest first; a key is given once. */
  chain?: boolean
  /** Keys to leave out. */
  ignore?: Iterable<PropertyKey>
}
