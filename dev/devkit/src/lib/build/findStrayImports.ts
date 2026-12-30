import repo from '../../../../../repo.config.ts'
import type { BundledWorkspace } from './BundledWorkspace'
import type { Metafile } from 'esbuild'
import fs from 'fs-extra'
import { isOutsideDirectory } from '../../repo/files/isOutsideDirectory'
import upath from 'upath'

// What stands in front of the path of a file that a plugin of the bundler
// loads. A drive is one letter.
const NAMESPACE = /^\(?[\w-]{2,}\)?:/
const PACKAGES = repo.root.nodeModules

/**
 * The imports by which a bundle took in a file that it may not hold, a line each. It may hold the files of its
 * workspace's directory, those of another workspace that is imported by its package name, and installed packages. A file
 * is where its real path is, whatever link led to it.
 */
export function findStrayImports(
  /** The files in the bundle, as the bundler lists them. */
  inputs: Metafile['inputs'],
  options: {
    /** What the paths of the bundler are from. */
    cwd: string
    workspaces: readonly BundledWorkspace[]
  }
): string[] {
  const fileOf = createRealPathOf(options.cwd)
  const ownerOf = createOwnerOf(options.workspaces)
  const bundled = Object.entries(inputs).flatMap(([importer, { imports }]) => {
    return imports
      .filter(({ external }) => {
        return !external
      })
      .map(({ path, original = path }) => {
        return { importer, path, specifier: original }
      })
  })
  const strays = bundled.filter(({ importer, path, specifier }) => {
    const target = ownerOf(fileOf(path))
    return !target || (target !== ownerOf(fileOf(importer)) && !isNamedBy(specifier, target))
  })
  const imported = new Set(
    bundled.map(({ path }) => {
      return path
    })
  )
  const strayEntries = Object.keys(inputs).filter((input) => {
    return !imported.has(input) && !ownerOf(fileOf(input))
  })
  return [
    ...strays.map(({ importer, path, specifier }) => {
      return `${importer} imports "${specifier}", which is ${fileOf(path)}: not in its workspace's directory, not a package, and not a workspace imported by its name.`
    }),
    ...strayEntries.map((input) => {
      return `${fileOf(input)} is bundled, and is in no workspace's directory and no package.`
    }),
  ]
}

function createRealPathOf(cwd: string): (input: string) => string {
  const known = new Map<string, string>()
  return (input) => {
    const path = known.get(input) ?? realPathOf(upath.resolve(cwd, input.replace(NAMESPACE, '')))
    known.set(input, path)
    return path
  }
}

// A module that a plugin makes up is no file: it has the path it was given
function realPathOf(path: string): string {
  return fs.existsSync(path) ? upath.toUnix(fs.realpathSync.native(path)) : path
}

// Which workspace a file is in, or that it is in an installed package
function createOwnerOf(
  workspaces: readonly BundledWorkspace[]
): (file: string) => BundledWorkspace | typeof PACKAGES | undefined {
  const directories = workspaces.map((workspace) => {
    return { workspace, directory: realPathOf(workspace.dirpath) }
  })
  return (file) => {
    if (file.split('/').includes(PACKAGES)) {
      return PACKAGES
    }
    return directories.find(({ directory }) => {
      return !isOutsideDirectory(upath.relative(directory, file))
    })?.workspace
  }
}

function isNamedBy(specifier: string, owner: BundledWorkspace | typeof PACKAGES): boolean {
  return owner === PACKAGES
    ? !specifier.startsWith('.') && !upath.isAbsolute(specifier)
    : owner.name !== undefined && (specifier === owner.name || specifier.startsWith(`${owner.name}/`))
}
