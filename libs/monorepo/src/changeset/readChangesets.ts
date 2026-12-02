import cp from 'node:child_process'
import fs from 'fs-extra'
import pathe from 'pathe'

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
  const dir = pathe.join(root, '.changeset')
  const changesets = new Map<string, ChangesetNaming[]>()
  const files = (fs.existsSync(dir) ? fs.readdirSync(dir).sort() : []).filter(
    (file) => file.endsWith('.md') && file !== 'README.md'
  )
  if (!files.length) {
    return changesets
  }

  // The commit that last added each file, from one `git log`, newest first: a line with the commit, then its files
  const addedBy = new Map<string, string>()
  let commit = ''
  const log = cp.execFileSync(
    'git',
    ['log', '--diff-filter=A', '--format=commit %H', '--name-only', '--', '.changeset'],
    {
      cwd: root,
      encoding: 'utf8',
      maxBuffer: 2 ** 28,
      stdio: ['ignore', 'pipe', 'pipe'],
    }
  )
  for (const line of log.split(/\r?\n/).filter(Boolean)) {
    if (line.startsWith('commit ')) {
      commit = line.slice('commit '.length)
    } else if (!addedBy.has(line)) {
      addedBy.set(line, commit)
    }
  }

  for (const file of files) {
    const header = fs.readFileSync(pathe.join(dir, file), 'utf8').match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? ''
    const added = addedBy.get(`.changeset/${file}`) ?? ''
    for (const [, name, bump] of header.matchAll(/^['"]?([^'":\s]+)['"]?\s*:\s*(patch|minor|major)\s*$/gm)) {
      changesets.set(name, [
        ...(changesets.get(name) ?? []),
        { file, bump: bump as ChangesetNaming['bump'], added },
      ])
    }
  }
  return changesets
}
