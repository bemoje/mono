import type { SeenMarks } from './SeenMarks'

/**
 * The marks that can still count: those made against the release their workspace is at now, of no workspace in
 * `released`. A mark of an older release is dead: it is ignored, and removed here so that it does not pile up.
 */
export function pruneSeenMarks(
  marks: SeenMarks,
  /** The commit of the last release of each published workspace, by name. */
  since: Readonly<Record<string, string>>,
  /** The workspaces that a release is about to leave: all their marks are dead. */
  released: readonly string[]
): SeenMarks {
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
