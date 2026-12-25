import repo from '../../../../../repo.config.ts'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import upath from 'upath'

/**
 * Writes `.changeset/<prefix>-<time>.md`, a changeset that bumps every named package by the same step, with the
 * summary as the text of its changelog entry. Returns its path from the repo root.
 *
 * @param now - The time in the file name. Defaults to now.
 */
// eslint-disable-next-line @typescript-eslint/max-params
export function writeChangeset(
  prefix: string,
  names: string[],
  bump: 'patch' | 'minor' | 'major',
  summary: string,
  now: Date = new Date()
): string {
  const time = now.toISOString().slice(0, 19).replaceAll(/[-:T]/g, '')
  const file = `${repo.paths.changesets}/${prefix}-${time}.md`
  fs.outputFileSync(
    upath.join(getRepoRootDirpath(), file),
    `---\n${names
      .map((name) => {
        return `'${name}': ${bump}`
      })
      .join('\n')}\n---\n\n${summary}\n`
  )
  return file
}
