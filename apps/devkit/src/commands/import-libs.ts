import { CheckFailedError } from '../lib/CheckFailedError'
import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { findWorkspaceContaining } from '@bemoje/monorepo/findWorkspaceContaining'
import fse from 'fs-extra'
import { insertLibImports } from '@bemoje/monorepo/insertLibImports'
import { listLibImports } from '@bemoje/monorepo/listLibImports'
import upath from 'upath'

/**
 * `dk import-libs <filepath>`: inserts the import of each export of a lib that the file uses and does not have, except
 * those of the workspace the file is in, and says how many. A relative path is from where devkit was started:
 * `INIT_CWD`, which yarn sets, else the folder devkit is in.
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
  if (!fse.existsSync(absolute)) {
    throw new CheckFailedError(`${filepath} does not exist.`)
  }
  const ownPackage = findWorkspaceContaining(absolute)?.name
  const candidates = listLibImports().filter(({ packageName }) => {
    return packageName !== ownPackage
  })
  const { source, inserted } = insertLibImports(fse.readFileSync(absolute, 'utf8'), absolute, candidates)
  if (!inserted.length) {
    logger.log('Nothing is missing.')
    return
  }
  fse.writeFileSync(absolute, source)
  logger.log('Imports inserted: ', inserted.length)
}
