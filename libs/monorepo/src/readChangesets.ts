import { BuiltPackageFile } from './BuiltPackageFile'
import type { ChangesetNaming } from './types/ChangesetNaming'
import { RepoFolder } from './RepoFolder'
import fs from 'fs-extra'
import { runProgramSync } from '@bemoje/run/runProgramSync'
import upath from 'upath'

/**
 * The changesets in the .changeset folder of the repo, by the name of each package they name.
 *
 * @param root - The repo root.
 */
export function readChangesets(root: string): Map<string, ChangesetNaming[]> {
  const dir = upath.join(root, RepoFolder.changesets)
  const changesets = new Map<string, ChangesetNaming[]>()
  const files = (fs.existsSync(dir) ? fs.readdirSync(dir).sort() : []).filter((file) => {
    return file.endsWith('.md') && file !== BuiltPackageFile.readme
  })
  if (!files.length) {
    return changesets
  }

  // The commit that last added each file, from one `git log`, newest first: a line with the commit, then its files
  const addedBy = new Map<string, string>()
  let commit = ''
  const { stdout: log } = runProgramSync(
    'git',
    ['log', '--diff-filter=A', '--format=commit %H', '--name-only', '--', RepoFolder.changesets],
    { cwd: root }
  )
  for (const line of log.split(/\r?\n/).filter(Boolean)) {
    if (line.startsWith('commit ')) {
      commit = line.slice('commit '.length)
    } else if (!addedBy.has(line)) {
      addedBy.set(line, commit)
    }
  }

  for (const file of files) {
    const header = fs.readFileSync(upath.join(dir, file), 'utf8').match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? ''
    const added = addedBy.get(`${RepoFolder.changesets}/${file}`) ?? ''
    for (const [, name, bump] of header.matchAll(/^['"]?([^'":\s]+)['"]?\s*:\s*(patch|minor|major)\s*$/gm)) {
      changesets.set(name, [
        ...(changesets.get(name) ?? []),
        { file, bump: bump as ChangesetNaming['bump'], added },
      ])
    }
  }
  return changesets
}
