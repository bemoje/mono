/**
 * Creates a function that merges objects based on a predicate function.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function createObjectMerger(predicate: (value: any, key: string, obj: Record<string, any>) => boolean) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return function objMerge(target: Record<string, any>, ...sources: Record<string, any>[]) {
    for (const src of sources) {
      for (const [key, value] of Object.entries(src)) {
        if (predicate(value, key, src)) {
          target[key] = value
        }
      }
    }
    return target
  }
}
