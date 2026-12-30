import type * as example from '../examples/objectsToTable.example'

/**
 * A table of the objects: the header row, then a row for each object.
 *
 * @see {@link example}
 */
export function objectsToTable<T extends object, E = undefined>(
  objects: readonly T[],
  options: {
    /** The columns: the keys of the objects as first seen, when left out. */
    headers?: readonly string[]
    /** What a property that is missing or `undefined` gives; `null` is kept. */
    emptyCell?: E
  } = {}
): [headers: string[], ...rows: (CellOf<T> | E)[][]] {
  const headers = [...(options.headers ?? new Set(objects.flatMap(Object.keys)))]
  const rows = objects.map((object) => {
    return headers.map((header) => {
      const value = valueOf(object, header)
      return (value === undefined ? options.emptyCell : value) as CellOf<T> | E
    })
  })
  return [headers, ...rows]
}

type CellOf<T> = T extends unknown ? Exclude<T[Exclude<keyof T, symbol>], undefined> : never

function valueOf(object: object, header: string): unknown {
  // the getter of a class is a value, what every object inherits, such as its
  // constructor, is not
  const isInheritedByAll = !Object.hasOwn(object, header) && header in Object.prototype
  return isInheritedByAll ? undefined : Reflect.get(object, header)
}
