/**
 * Preserves the name and length of a function or class constructor
 */
export function setNameAndLength<
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  S extends ((...args: any[]) => any) | (new (...args: any[]) => any),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  F extends ((...args: any[]) => any) | (new (...args: any[]) => any),
>(source: S, target: F, lengthDelta: number = 0): F {
  return Object.defineProperties(target, {
    name: { configurable: true, value: source.name }, //
    length: { configurable: true, value: source.length + lengthDelta },
  })
}
