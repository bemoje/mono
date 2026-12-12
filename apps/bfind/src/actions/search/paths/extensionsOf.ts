import type { SearchOptions } from '../SearchOptions'

/** The extensions of the files of a search: those it searches, all when none, and those it leaves out. */
export type Extensions = { wanted: string[]; ignored: string[] }

/** The `!` that an extension starts with, each of which moves it to the other side, as one of a glob does. */
const NEGATIONS = /^!*/

/** The extensions of `ext` as written: one that starts with `!` is left out (`-e ts '!json'`). */
export function extensionsOf({ ext = [] }: SearchOptions): Extensions {
  const extensions: Extensions = { wanted: [], ignored: [] }
  for (const written of ext) {
    // it matches: it may be empty
    const negations = NEGATIONS.exec(written)![0].length
    extensions[negations % 2 === 1 ? 'ignored' : 'wanted'].push(written.slice(negations))
  }
  return extensions
}
