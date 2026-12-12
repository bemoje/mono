import { BuiltPackageFile } from './BuiltPackageFile'
import type { GraphModule } from './types/GraphModule'
import { NODE_MODULES } from './internal/NODE_MODULES'
import fs from 'fs-extra'
import { getTypesPackageName } from './getTypesPackageName'
import { isTypesPackageName } from './isTypesPackageName'
import { splitNodeModulesPath } from './internal/splitNodeModulesPath'
import upath from 'upath'

/**
 * Maps every package the given modules import to a caret range of its installed version, ready to be put in the
 * 'dependencies' of a package.json. Sorted by package name.
 *
 * If a package ships no types of its own and its `@types/` package is installed, that is included too.
 *
 * @param modules - Modules of a dependency graph.
 * @param root - The repo root: the `root` of the dependency graph.
 */
export function getExternalDependencyVersions(modules: GraphModule[], root: string): Record<string, string> {
  const versions: Record<string, string> = {}

  for (const dependency of modules.flatMap((module) => {
    return module.dependencies
  })) {
    if (dependency.kind !== 'external' || !dependency.name || dependency.name in versions) {
      continue
    }
    const { name, resolved } = dependency
    // An external dependency is resolved to a file in node_modules: the package is in the same one
    const [installedFor] = splitNodeModulesPath(resolved)!
    const packageDir = upath.join(root, installedFor, NODE_MODULES, name)
    const pkg = readPackageJson(packageDir)
    versions[name] = toCaretRange(pkg?.version)

    const typesName = getTypesPackageName(name)
    const typesPkg =
      isTypesPackageName(name) || hasOwnTypes(packageDir, pkg)
        ? undefined
        : readPackageJson(upath.join(root, NODE_MODULES, typesName))
    if (typesPkg) {
      versions[typesName] = toCaretRange(typesPkg.version)
    }
  }

  return Object.fromEntries(
    Object.entries(versions).sort(([a], [b]) => {
      return a.localeCompare(b)
    })
  )
}

interface InstalledPackageJson {
  version?: string
  types?: string
  typings?: string
  exports?: unknown
}

function readPackageJson(dirpath: string): InstalledPackageJson | undefined {
  return fs.readJsonSync(upath.join(dirpath, BuiltPackageFile.packageJson), { throws: false }) ?? undefined
}

function hasOwnTypes(packageDir: string, pkg: InstalledPackageJson | undefined): boolean {
  return (
    !!pkg?.types ||
    !!pkg?.typings ||
    JSON.stringify(pkg?.exports ?? '').includes('"types"') ||
    fs.existsSync(upath.join(packageDir, 'index.d.ts'))
  )
}

function toCaretRange(version: string | undefined): string {
  return version ? `^${version}` : ''
}
