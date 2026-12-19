import type { SeenMarks } from './types/SeenMarks'

/**
 * The marks that can still count: those made against the release their workspace is at now, of no workspace in
 * `released`. A mark of an older release is dead: `getSeenWhy` ignores it, and it is removed so that it does not pile up.
 *
 * @param since - The commit of the last release of each published workspace, by name.
 * @param released - The workspaces that a release is about to leave: all their marks are dead.
 */
export function pruneSeenMarks(marks: SeenMarks, since: Record<string, string>, released: string[]): SeenMarks {
  const pruned: SeenMarks = {}
  for (const [name, list] of Object.entries(marks)) {
    const kept = released.includes(name)
      ? []
      : list.filter((mark) => {
          return mark.since === since[name]
        })
    if (kept.length) {
      pruned[name] = kept
    }
  }
  return pruned
}
