import { matchesGlobs } from './internal/matchesGlobs'

/**
 * Whether a file is in the selection of a run: a glob of the selection matches it or a folder above it, and none with a
 * leading `!` does. No selection selects every file; one of excluding globs only, every file they do not exclude.
 *
 * @param file - From the root, or absolute.
 * @param selection - Globs from the root.
 * @param root - The root of the run.
 */
export function isSelected(file: string, selection: readonly string[], root: string): boolean {
  if (selection.length === 0) {
    return true
  }
  const globs = selection.every((glob) => {
    return glob.startsWith('!')
  })
    ? ['**', ...selection]
    : selection
  return matchesGlobs(file, globs, root, true)
}
