import type { Example } from './Example'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import { resolveWritable } from '../../repo/files/resolveWritable'
import upath from 'upath'
import { withExampleLink } from './withExampleLink'

/**
 * Writes the link to an example into the file it shows, where it is missing.
 *
 * @returns Whether it was.
 * @throws When a link leads out of the repo to the file.
 */
export async function linkExample({ file, name, source }: Example): Promise<boolean> {
  const root = getRepoRootDirpath()
  const text = await fs.readFile(upath.join(root, source), 'utf8')
  const specifier = upath.relative(upath.dirname(source), file).replace(/\.ts$/, '')
  const linked = withExampleLink(text, { name, specifier })
  if (linked === text) {
    return false
  }
  await fs.writeFile(resolveWritable(root, source), linked)
  return true
}
