import repo from '../../../../../repo.config.ts'
import type { LibEntry } from './LibEntry'
import type { PackageJson } from 'type-fest'
import upath from 'upath'

const INDEX = { '.': `./${repo.workspace.src}/${repo.workspace.entry.lib}` } as const

/**
 * The entries of a lib, the index first: what the `exports` of its package.json name, which the cleanup writes. The
 * files of each are directly in the directory of the built code, but those of a type are in a directory of types, as its
 * source is: a type and a value whose names differ only in case are one file name on Windows and macOS.
 */
export function getLibEntries(packageJson: PackageJson): LibEntry[] {
  const subpaths = { ...INDEX, ...(packageJson.exports as Record<string, string> | undefined) }
  return Object.entries(subpaths).map(([subpath, source]) => {
    const kind = kindOfEntry(subpath, source, packageJson)
    const basename = upath.basename(source, '.ts')
    const name = kind === 'type' ? `${repo.workspace.types}/${basename}` : basename
    const file = `${upath.dirname(repo.libBuild.code)}/${name}`
    return { subpath, kind, source, name, code: `${file}.js`, types: `${file}.d.ts` }
  })
}

function kindOfEntry(subpath: string, source: string, { sideEffects }: PackageJson): LibEntry['kind'] {
  if (subpath === '.') {
    return 'index'
  }
  if (Array.isArray(sideEffects) && sideEffects.includes(source)) {
    return 'side-effect'
  }
  return upath.basename(upath.dirname(source)) === repo.workspace.types ? 'type' : 'value'
}
