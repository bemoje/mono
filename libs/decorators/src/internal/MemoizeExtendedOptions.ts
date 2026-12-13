/** The options of the memoize decorators that memoizee does not have. */
export interface MemoizeExtendedOptions {
  /**
   * Whether to share the cache between instances of the class.
   * If true, one instance can cause other instances to return the same memoized value.
   */
  instancesShareCache?: boolean
}
