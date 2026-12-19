import type { Workspace } from './Workspace'
import { createHash } from 'node:crypto'
import fs from 'fs-extra'
import { hashOfFile } from './hashOfFile'
import { isTestFile } from './isTestFile'

/**
 * A hash of the source of a workspace: the names and the content (`hashOfFile`) of the `.ts` files of its src/ that are
 * not tests. It changes when one of them is added, removed, renamed or edited.
 */
export function hashOfWorkspaceSource(workspace: Workspace): string {
  const dir = workspace.srcDir
  const hash = createHash('sha256')
  for (const file of fs.readdirSync(workspace.absolute(dir), { recursive: true, encoding: 'utf8' }).sort()) {
    if (file.endsWith('.ts') && !isTestFile(file)) {
      hash.update(file).update(hashOfFile(`${dir}/${file}`))
    }
  }
  return hash.digest('hex')
}
