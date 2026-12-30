import { CheckFailedError } from '../lib/CheckFailedError'
import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import fs from 'fs-extra'
import { insertLibImports } from '../lib/scaffold/insertLibImports'
import { getRepoRootDirpath } from '../repo/workspaces/getRepoRootDirpath'
import { listLibImports } from '../repo/exports/listLibImports'
import { resolveWritable } from '../repo/files/resolveWritable'
import upath from 'upath'

/**
 * `dk import-libs <filepath>`: inserts the import of each export of a lib that the file uses and does not have, and says
 * how many. A relative path is from where devkit was started, as yarn
 * says, else from the directory devkit is in.
 *
 * @throws For a file outside the repo, or that a link leads out of it to: it is not written.
 */
export async function importLibsAction({
  args,
  logger,
}: RunContextOf<DevkitCommands['import-libs']>): Promise<void> {
  const [filepath] = args
  const absolute = upath.resolve(process.env.INIT_CWD ?? process.cwd(), filepath)
  if (!/\.[cm]?tsx?$/.test(absolute) || absolute.endsWith('.d.ts')) {
    throw new CheckFailedError(`${filepath} is not a TypeScript file.`)
  }
  if (!fs.existsSync(absolute)) {
    throw new CheckFailedError(`${filepath} does not exist.`)
  }
  const candidates = listLibImports()
  const { source, inserted } = insertLibImports(fs.readFileSync(absolute, 'utf8'), absolute, candidates)
  if (!inserted.length) {
    logger.log('Nothing is missing.')
    return
  }
  fs.writeFileSync(resolveWritable(getRepoRootDirpath(), absolute), source)
  logger.log('Imports inserted: ', inserted.length)
}
