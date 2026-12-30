import repo from '../../../../../repo.config.ts'
import type { GraphModule } from './GraphModule'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '../workspaces/getRepoRootDirpath'
import { getTypesPackageName } from '../packages/getTypesPackageName'
import { isTypesPackageName } from '../packages/isTypesPackageName'
import { splitNodeModulesPath } from '../packages/splitNodeModulesPath'
import upath from 'upath'
import { sortKeys } from '@bemoje/iter/sortKeys'

/**
 * Maps every package the given modules import to a caret range of its installed version, ready to be put in the
 * 'dependencies' of a package.json. Sorted by package name.
 *
 * If a package ships no types of its own and its `@types/` package is installed, that is included too.
 *
 * @param modules - Modules of a dependency graph.
 */
export function getExternalDependencyVersions(modules: GraphModule[]): Record<string, string> {
  const root = getRepoRootDirpath()
  const versions: Record<string, string> = {}

  for (const dependency of modules.flatMap((module) => {
    return module.dependencies
  })) {
    if (dependency.kind !== 'external' || !dependency.name || Object.hasOwn(versions, dependency.name)) {
      continue
    }
    const { name, resolved } = dependency
    // An external dependency is resolved to a file in node_modules: the package is in the same one
    const [installedFor] = splitNodeModulesPath(resolved)!
    const packageDir = upath.join(root, installedFor, repo.paths.nodeModules, name)
    const pkg = readPackageJson(packageDir)
    versions[name] = toCaretRange(pkg?.version)

    const typesName = getTypesPackageName(name)
    const typesPkg =
      isTypesPackageName(name) || hasOwnTypes(packageDir, pkg)
        ? undefined
        : readPackageJson(upath.join(root, repo.paths.nodeModules, typesName))
    if (typesPkg) {
      versions[typesName] = toCaretRange(typesPkg.version)
    }
  }

  return sortKeys(versions, (a, b) => {
    return a.localeCompare(b)
  })
}

interface InstalledPackageJson {
  version?: string
  types?: string
  typings?: string
  exports?: unknown
}

function readPackageJson(dirpath: string): InstalledPackageJson | undefined {
  return fs.readJsonSync(upath.join(dirpath, repo.workspace.packageJson), { throws: false }) ?? undefined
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
