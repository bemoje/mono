import type { LibSideEffectEntry } from './LibSideEffectEntry'
import type { PackageJson } from 'type-fest'
import upath from 'upath'

/**
 * The modules of a lib that are imported for what they do when they load, as the `sideEffects` of its package.json
 * names their files: `"sideEffects": ["./src/internal/enable.ts"]`. Each is a subpath of the lib by the name of its
 * file (`<lib>/enable`), which `dk cleanup` writes. A lib whose `sideEffects` is `false` has none.
 */
export function getLibSideEffectEntries(packageJson: PackageJson): LibSideEffectEntry[] {
  const sources = Array.isArray(packageJson.sideEffects) ? packageJson.sideEffects : []
  return sources.map((source) => {
    return { name: upath.basename(source, upath.extname(source)), source }
  })
}
