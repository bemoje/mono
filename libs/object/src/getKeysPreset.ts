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
      return (o: object) => {
        return Object.getOwnPropertyNames(o)
          .filter((k) => {
            return !isEnumerable(o, k)
          })
          .filter((k) => {
            return !ignore.has(k)
          }) as KeysPrimitiveTypeFrom<KT>[]
      }
    } else if (options?.ignoreNonEnumerable) {
      return (o: object) => {
        return Object.keys(o).filter((k) => {
          return !ignore.has(k)
        }) as KeysPrimitiveTypeFrom<KT>[]
      }
    } else {
      return (o: object) => {
        return Object.getOwnPropertyNames(o).filter((k) => {
          return !ignore.has(k)
        }) as KeysPrimitiveTypeFrom<KT>[]
      }
    }
  } else if (options?.ignoreStrings) {
    if (options?.ignoreEnumerable) {
      return (o: object) => {
        return Reflect.ownKeys(o)
          .filter((k) => {
            return typeof k !== 'string'
          })
          .filter((k) => {
            return !isEnumerable(o, k)
          })
          .filter((k) => {
            return !ignore.has(k)
          }) as KeysPrimitiveTypeFrom<KT>[]
      }
    } else if (options?.ignoreNonEnumerable) {
      return (o: object) => {
        return Reflect.ownKeys(o)
          .filter((k) => {
            return typeof k !== 'string'
          })
          .filter((k) => {
            return isEnumerable(o, k)
          })
          .filter((k) => {
            return !ignore.has(k)
          }) as KeysPrimitiveTypeFrom<KT>[]
      }
    } else {
      return (o: object) => {
        return Reflect.ownKeys(o)
          .filter((k) => {
            return typeof k !== 'string'
          })
          .filter((k) => {
            return !ignore.has(k)
          }) as KeysPrimitiveTypeFrom<KT>[]
      }
    }
  } else {
    if (options?.ignoreEnumerable) {
      return (o: object) => {
        return Reflect.ownKeys(o)
          .filter((k) => {
            return !isEnumerable(o, k)
          })
          .filter((k) => {
            return !ignore.has(k)
          }) as KeysPrimitiveTypeFrom<KT>[]
      }
    } else if (options?.ignoreNonEnumerable) {
      return (o: object) => {
        return Reflect.ownKeys(o)
          .filter((k) => {
            return isEnumerable(o, k)
          })
          .filter((k) => {
            return !ignore.has(k)
          }) as KeysPrimitiveTypeFrom<KT>[]
      }
    } else {
      return (o: object) => {
        return Reflect.ownKeys(o).filter((k) => {
          return !ignore.has(k)
        }) as KeysPrimitiveTypeFrom<KT>[]
      }
    }
  }
}
