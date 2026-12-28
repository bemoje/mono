import repo from '../../../../../repo.config.ts'
import type { LibEntry } from '../../repo/exports/LibEntry'
import upath from 'upath'

/**
 * The declaration file of an entry of a lib other than the index: its one name, from the index. The index holds every
 * declaration, so that no type is in a file that no subpath of the package names: a program that emits declarations
 * and infers such a type does not compile (TS2883).
 */
export function renderEntryDeclaration({ kind, types, subpath }: LibEntry): string {
  if (kind === 'side-effect') {
    return 'export {}\n'
  }
  const index = upath.relative(upath.dirname(types), repo.libBuild.code)
  const specifier = index.startsWith('.') ? index : `./${index}`
  return `export ${kind === 'type' ? 'type ' : ''}{ ${subpath.slice('./'.length)} } from '${specifier}'\n`
}
