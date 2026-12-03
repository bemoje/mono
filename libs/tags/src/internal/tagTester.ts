import type { Tags } from '../types/Tags'
import compileTags from './compileTags'

/**
 * Asks the tags of a set of one path at a time, the index's and any other path alike: for a path, a function that
 * tells whether it has a tag, each tag run once for the path, those it is made of first. A name of no tag, a tag in a
 * cycle and one that says nothing have no path.
 */
export default function tagTester(tags: Tags<string>): (path: string) => (name: string) => boolean {
  const { byName } = compileTags(tags)
  return (path) => {
    const known = new Map<string, boolean>()
    const has = (name: string): boolean => {
      if (!known.has(name)) {
        const tag = byName.get(name)
        const { files, any, all, not } = tag?.definition ?? { files: [], any: [], all: [], not: [] }
        const isBase = files.length || any.length ? tag!.files(path) || any.some(has) : true
        known.set(name, !!tag && isBase && all.every(has) && !not.some(has))
      }
      return known.get(name)!
    }
    return has
  }
}
