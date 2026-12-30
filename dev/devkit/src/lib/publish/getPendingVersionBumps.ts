import repo from '../../../../../repo.config.ts'
import fs from 'fs-extra'
import { resolveRemovable } from '../../repo/files/resolveRemovable'
import { resolveWritable } from '../../repo/files/resolveWritable'
import { runChangesetCli } from '../changeset/runChangesetCli'
import upath from 'upath'

/**
 * The version bumps that `changeset version` would apply, one line each, from `changeset status` of the changesets
 * CLI. Undefined when that cannot be asked. It fails when nothing differs from the base branch and there is no
 * changeset at all: nothing is pending then.
 */
export async function getPendingVersionBumps(): Promise<string[] | undefined> {
  const statusFile = resolveRemovable(
    process.cwd(),
    upath.join(repo.paths.cache, `changeset-status.${process.pid}.json`)
  )
  fs.ensureDirSync(resolveWritable(process.cwd(), repo.paths.cache))
  const { failed, all } = await runChangesetCli(['status', `--output=${statusFile}`], {
    reject: false,
    all: true,
  })
  if (failed) {
    return all.includes('no changesets were found') ? [] : undefined
  }
  try {
    const { releases } = fs.readJsonSync(statusFile) as {
      releases: { name: string; type: string; oldVersion: string; newVersion: string }[]
    }
    return releases
      .filter((release) => {
        return release.type !== 'none'
      })
      .map((r) => {
        return `  ${r.name}: ${r.oldVersion} -> ${r.newVersion} (${r.type})`
      })
  } finally {
    fs.removeSync(statusFile)
  }
}
