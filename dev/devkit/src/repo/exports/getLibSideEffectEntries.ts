import repo from '../../../../../repo.config.ts'
import type { LibSideEffectEntry } from './LibSideEffectEntry'
import type { PackageJson } from '@bemoje/types/PackageJson'
import upath from 'upath'

/**
 * The modules of a lib that are imported for what they do when they load, as the `sideEffects` of its package.json
 * names their files: `"sideEffects": ["./src/internal/enable.ts"]`. Each is a subpath of the lib by the name of its
 * file (`<lib>/enable`), which `dk cleanup` writes, and is built into a file of its own that takes the lib from the
 * built index, so the lib loads once. A lib whose `sideEffects` is `false` has none.
 */
export function getLibSideEffectEntries(packageJson: PackageJson): LibSideEffectEntry[] {
  const sources = Array.isArray(packageJson.sideEffects) ? packageJson.sideEffects : []
  const dir = upath.dirname(repo.libBuild.code)
  return sources.map((source) => {
    const name = upath.basename(source, upath.extname(source))
    return {
      name,
      source,
      code: `${dir}/${name}.js`,
      types: `${dir}/${name}.d.ts`,
      sourceMap: `${dir}/${name}.js.map`,
    }
  })
}
