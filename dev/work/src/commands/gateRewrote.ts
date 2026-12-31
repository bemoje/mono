import type { RunGit } from '../git/runGit'
import { runGit } from '../git/runGit'

/**
 * The files whose content differs between the tree before the steps that rewrite and the one after them, under
 * `rewrote:`; none when nothing differs, or a tree is not known.
 */
export function rewroteText(trees: { before: string; after: string }, run: RunGit = runGit): string | undefined {
  const { before, after } = trees
  if (!before || !after) {
    return undefined
  }
  const files = run(['diff', '--name-only', '--no-renames', before, after], process.cwd()).trimEnd()
  return files ? `rewrote:\n${files.replaceAll(/^/gm, '  ')}` : undefined
}
