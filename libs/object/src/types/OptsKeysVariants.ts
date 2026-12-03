interface IOptsKeys {
  ignoreEnumerable?: boolean
  ignoreNonEnumerable?: boolean
}
interface IOptsEnumerableKeys extends IOptsKeys {
  ignoreEnumerable?: false
  ignoreNonEnumerable: true
}
interface IOptsNonEnumerableKeys extends IOptsKeys {
  ignoreEnumerable: true
  ignoreNonEnumerable?: false
}
interface IOptsEnumerableAndNonEnumerableKeys extends IOptsKeys {
  ignoreEnumerable?: false
  ignoreNonEnumerable?: false
}

/**
 * The variants of the options that choose keys by enumerability: enumerable, non-enumerable, or both.
 */
export type OptsKeysVariants = IOptsEnumerableKeys | IOptsNonEnumerableKeys | IOptsEnumerableAndNonEnumerableKeys
