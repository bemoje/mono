import repo from '../../../../../repo.config.ts'
import type { Example } from './Example'
import { findWorkspaceContaining } from '../../repo/workspaces/findWorkspaceContaining'
import fs from 'fs-extra'
import { parseCode } from './parseCode'
import { shownImportOf } from './shownImportOf'
import upath from 'upath'

/**
 * Reads an example file, given by its path from the root.
 *
 * @throws {Error} When it does not import the export it is named after from a
 * file of the lib.
 */
export async function readExample(file: string): Promise<Example> {
  const workspace = findWorkspaceContaining(file)!
  const name = upath.basename(file).split('.')[0]!
  const text = await fs.readFile(workspace.absolute(file), 'utf8')
  const shown = shownImportOf(parseCode(text))?.moduleSpecifier.text
  const source = shown && `${upath.join(upath.dirname(file), shown)}.ts`
  const places = [workspace.srcDir, upath.join(workspace.srcDir, repo.workspace.types)].map((dirpath) => {
    return `${dirpath}/${name}.ts`
  })
  if (!source || !places.includes(source) || !(await fs.pathExists(workspace.absolute(source)))) {
    throw new Error(
      `It imports no "${name}" from a file of that name in ${places.map(upath.dirname).join(' or ')}.`
    )
  }
  return { file, name, text, source, specifier: `${workspace.name}/${name}` }
}
