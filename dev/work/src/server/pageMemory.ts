import { treeWatcher } from './treeWatch'

/** What the answers of the pages are made of that is kept while what it was made of is the same. */
export type PageMemory = {
  /**
   * What `make` gave under `key`, for as long as `stamp` is the same; made anew, and not kept, with no stamp. What is
   * rejected is not kept either. The stamp is taken before what is made is read, so a change meanwhile makes it again.
   */
  readonly recall: <T>(key: string, stamp: string | undefined, make: () => Promise<T>) => Promise<T>
  /** Another text once anything under the directory has changed; none when that cannot be told. */
  readonly treeStamp: (directory: string) => Promise<string | undefined>
  readonly close: () => void
}

/** Keeps nothing: for one answer on its own. */
export const NO_MEMORY: PageMemory = {
  recall: (_key, _stamp, make) => {
    return make()
  },
  treeStamp: async () => {
    return
  },
  close: () => {},
}

/** A memory for as long as the server runs; `onTreeChange` is called at each change under a watched directory. */
export function pageMemory(onTreeChange: () => void): PageMemory {
  const kept = new Map<string, { readonly stamp: string; readonly value: Promise<unknown> }>()
  const trees = treeWatcher(onTreeChange)
  return {
    recall: <T>(key: string, stamp: string | undefined, make: () => Promise<T>): Promise<T> => {
      const known = kept.get(key)
      if (stamp !== undefined && known?.stamp === stamp) {
        // The cast holds because a key is of one kind of thing
        return known.value as Promise<T>
      }
      const value = make()
      if (stamp === undefined) {
        kept.delete(key)
        return value
      }
      kept.set(key, { stamp, value })
      value.catch(() => {
        if (kept.get(key)?.value === value) {
          kept.delete(key)
        }
      })
      return value
    },
    treeStamp: trees.stampOf,
    close: () => {
      kept.clear()
      trees.close()
    },
  }
}
