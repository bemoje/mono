import type { SeenMark } from './types/SeenMark'

/**
 * The reasons of the marks that together cover every changed file, or undefined when one file is not covered. A file is
 * covered by a mark made against the same release (`since`) that names it with the hash of its content now.
 *
 * @param hashOf - The hash of the content of a file now.
 */
export function getSeenWhy(
  changed: string[],
  marks: SeenMark[],
  since: string,
  hashOf: (file: string) => string
): string | undefined {
  const valid = marks.filter((mark) => {
    return mark.since === since
  })
  const whys = new Set<string>()
  for (const file of changed) {
    const hash = hashOf(file)
    const mark = valid.find((candidate) => {
      return candidate.files[file] === hash
    })
    if (!mark) {
      return undefined
    }
    whys.add(mark.why)
  }
  return changed.length ? [...whys].join('; ') : undefined
}
