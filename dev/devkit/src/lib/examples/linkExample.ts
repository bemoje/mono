import type { Example } from './Example'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import upath from 'upath'
import { withExampleLink } from './withExampleLink'

/**
 * Writes the link to an example into the file it shows, where it is missing.
 *
 * @returns Whether it was.
 */
export async function linkExample({ file, name, source }: Example): Promise<boolean> {
  const filepath = upath.join(getRepoRootDirpath(), source)
  const text = await fs.readFile(filepath, 'utf8')
  const specifier = upath.relative(upath.dirname(source), file).replace(/\.ts$/, '')
  const linked = withExampleLink(text, { name, specifier })
  if (linked === text) {
    return false
  }
  await fs.writeFile(filepath, linked)
  return true
}
