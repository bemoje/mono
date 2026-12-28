/**
 * A table of the objects: the header row, then a row for each object. With no `headers`, the columns are the keys of
 * the objects as first seen. A property that is missing or `undefined` gives `emptyCell`; `null` is kept.
 * @example
 * objectsToTable([{ a: 1 }, { a: 2, b: 3 }], { emptyCell: '' })
 * // => [['a', 'b'], [1, ''], [2, 3]]
 */
export function objectsToTable<T extends object, E = undefined>(
  objects: readonly T[],
  options: { headers?: readonly string[]; emptyCell?: E } = {}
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
  // the getter of a class is a value, what every object inherits is not: `constructor`, `toString`
  const isInheritedByAll = !Object.hasOwn(object, header) && header in Object.prototype
  return isInheritedByAll ? undefined : Reflect.get(object, header)
}
