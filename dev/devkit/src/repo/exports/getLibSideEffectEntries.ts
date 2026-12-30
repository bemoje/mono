import type { LibSideEffectEntry } from './LibSideEffectEntry'
import type { PackageJson } from 'type-fest'
import upath from 'upath'

/**
 * The modules of a lib that are imported for what they do when they load, as the list of files with side effects in its
 * package.json names them. Each is a subpath of the lib by the name of its file, which the cleanup writes. A lib that
 * says it has no side effects has none.
 */
export function getLibSideEffectEntries(packageJson: PackageJson): LibSideEffectEntry[] {
  const sources = Array.isArray(packageJson.sideEffects) ? packageJson.sideEffects : []
  return sources.map((source) => {
    return { name: upath.basename(source, upath.extname(source)), source }
  })
}
