import type { GetKeysOptions } from './types/GetKeysOptions'
import type { KeysPrimitiveTypeFrom } from './types/KeysPrimitiveTypeFrom'
import type { OptsKeyTypeVariants } from './types/OptsKeyTypeVariants'
import type { OptsKeysVariants } from './types/OptsKeysVariants'
import { isEnumerable } from './isEnumerable'

/**
 * Creates a preset function for getting object keys with specific filtering options.
 */
export function getKeysPreset<K extends OptsKeysVariants, KT extends OptsKeyTypeVariants>(
  options?: GetKeysOptions<K, KT>
): (o: object) => KeysPrimitiveTypeFrom<KT>[] {
  const ignore = new Set(options?.ignore)
  if (options?.ignoreSymbols) {
    if (options?.ignoreEnumerable) {
      return (o: object) =>
        Object.getOwnPropertyNames(o)
          .filter((k) => !isEnumerable(o, k))
          .filter((k) => !ignore.has(k)) as KeysPrimitiveTypeFrom<KT>[]
    } else if (options?.ignoreNonEnumerable) {
      return (o: object) => Object.keys(o).filter((k) => !ignore.has(k)) as KeysPrimitiveTypeFrom<KT>[]
    } else {
      return (o: object) =>
        Object.getOwnPropertyNames(o).filter((k) => !ignore.has(k)) as KeysPrimitiveTypeFrom<KT>[]
    }
  } else if (options?.ignoreStrings) {
    if (options?.ignoreEnumerable) {
      return (o: object) =>
        Reflect.ownKeys(o)
          .filter((k) => typeof k !== 'string')
          .filter((k) => !isEnumerable(o, k))
          .filter((k) => !ignore.has(k)) as KeysPrimitiveTypeFrom<KT>[]
    } else if (options?.ignoreNonEnumerable) {
      return (o: object) =>
        Reflect.ownKeys(o)
          .filter((k) => typeof k !== 'string')
          .filter((k) => isEnumerable(o, k))
          .filter((k) => !ignore.has(k)) as KeysPrimitiveTypeFrom<KT>[]
    } else {
      return (o: object) =>
        Reflect.ownKeys(o)
          .filter((k) => typeof k !== 'string')
          .filter((k) => !ignore.has(k)) as KeysPrimitiveTypeFrom<KT>[]
    }
  } else {
    if (options?.ignoreEnumerable) {
      return (o: object) =>
        Reflect.ownKeys(o)
          .filter((k) => !isEnumerable(o, k))
          .filter((k) => !ignore.has(k)) as KeysPrimitiveTypeFrom<KT>[]
    } else if (options?.ignoreNonEnumerable) {
      return (o: object) =>
        Reflect.ownKeys(o)
          .filter((k) => isEnumerable(o, k))
          .filter((k) => !ignore.has(k)) as KeysPrimitiveTypeFrom<KT>[]
    } else {
      return (o: object) => Reflect.ownKeys(o).filter((k) => !ignore.has(k)) as KeysPrimitiveTypeFrom<KT>[]
    }
  }
}
