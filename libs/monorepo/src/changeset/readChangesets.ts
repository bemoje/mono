import cp from 'node:child_process'
import fs from 'fs-extra'
import upath from 'upath'

/** A changeset that names a package. */
export interface ChangesetNaming {
  /** The file of the changeset in .changeset/. */
  file: string
  /** The bump it asks for. */
  bump: 'patch' | 'minor' | 'major'
  /** The commit that added the file, or '' when it is not committed yet. */
  added: string
}

/**
 * The changesets in the .changeset folder of the repo, by the name of each package they name.
 *
 * @param root - The repo root.
 */
export function readChangesets(root: string): Map<string, ChangesetNaming[]> {
  const dir = upath.join(root, '.changeset')
  const changesets = new Map<string, ChangesetNaming[]>()
  for (const file of fs.existsSync(dir) ? fs.readdirSync(dir).sort() : []) {
    if (!file.endsWith('.md') || file === 'README.md') {
      continue
    }
    const header = fs.readFileSync(upath.join(dir, file), 'utf8').match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? ''
    const added = cp
      .execFileSync('git', ['log', '-1', '--diff-filter=A', '--format=%H', '--', `.changeset/${file}`], {
        cwd: root,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
      })
      .trim()
    for (const [, name, bump] of header.matchAll(/^['"]?([^'":\s]+)['"]?\s*:\s*(patch|minor|major)\s*$/gm)) {
      changesets.set(name, [
        ...(changesets.get(name) ?? []),
        { file, bump: bump as ChangesetNaming['bump'], added },
      ])
    }
  }
  return changesets
}
