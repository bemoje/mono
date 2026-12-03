import { LibBuiltFile } from './LibBuiltFile'
import type { PackageJson } from '@bemoje/types/PackageJson'
import type { Workspace } from '../workspace/Workspace'
import { WorkspaceKind } from '../workspace/WorkspaceKind'
import { getPackageJsonPublishedFields } from './getPackageJsonPublishedFields'
import { getPublishedDependencyRange } from './getPublishedDependencyRange'
import { getTypesPackageName } from './getTypesPackageName'

/** What `createLibPublishedPackageJson` returns. */
export interface LibPublishedPackageJson {
  /** The package.json to publish. */
  packageJson: Record<string, unknown>
  /** What the built files import that is neither a dependency of the lib, a peer dependency, nor in the root's dependencies. */
  unlisted: string[]
}

/**
 * The package.json that a lib is published with. It is written from the lib's own package.json and the root
 * package.json: name, version, description, sideEffects, keywords, the dependencies and peer dependencies, and the
 * author, license and repository of the root, and the node range of the root's engines. Its code is in lib/, as ESM
 * only, with a declaration file. CommonJS loads it with require() on node 22.12 and later.
 *
 * It exports the package itself and the subpaths that the `exports` of the lib's package.json name (`<name>/<fn>`,
 * which `fix-index-ts` writes, one for each file of the lib), and no other: the same names resolve from npm as in the
 * repo. Each of them is the whole package, since the lib is built into one file.
 *
 * The dependencies are those of the lib's package.json, a lib of the repo with the range its `workspace:` range
 * stands for, and what the built files import from the root's dependencies. Of each dependency whose types are in
 * an `@types` package that the lib or the root lists, that package too.
 *
 * @param options.workspace - The lib.
 * @param options.workspaces - The workspaces of the repo.
 * @param options.imported - The packages that the built files import (`getImportedPackageNames`).
 */
export function createLibPublishedPackageJson(options: {
  workspace: Workspace
  rootPackageJson: PackageJson
  workspaces: Workspace[]
  imported: string[]
}): LibPublishedPackageJson {
  const { workspace, rootPackageJson: root, workspaces, imported } = options
  const pkg = getPackageJsonPublishedFields(workspace.packageJson, WorkspaceKind.lib) as PackageJson
  const devDependencies = workspace.packageJson.devDependencies
  const peerDependencies = pkg.peerDependencies ?? {}

  const dependencies: Record<string, string> = Object.fromEntries(
    Object.entries(pkg.dependencies ?? {}).map(([name, range]) => [
      name,
      getPublishedDependencyRange(name, range!, workspaces),
    ])
  )
  const unlisted: string[] = []
  for (const name of imported) {
    if (dependencies[name] || peerDependencies[name]) {
      continue
    }
    if (root.dependencies?.[name]) {
      dependencies[name] = root.dependencies[name]
    } else {
      unlisted.push(name)
    }
  }

  const all = { ...root.dependencies, ...root.devDependencies, ...pkg.dependencies, ...devDependencies }
  for (const name of Object.keys(dependencies)) {
    const types = getTypesPackageName(name)
    if (all[types]) {
      dependencies[types] = all[types]
    }
  }

  // `default` and not `import`: on node 22.12 and later, require() loads an ES module, but only one that it reaches
  // under the `require` condition, which `default` matches and `import` does not
  const exportDef = { types: `./${LibBuiltFile.types}`, default: `./${LibBuiltFile.code}` }
  const node = root.engines?.node

  return {
    unlisted,
    packageJson: {
      name: pkg.name,
      version: pkg.version,
      description: pkg.description,
      type: 'module',
      sideEffects: pkg.sideEffects,
      publishConfig: { access: 'public' },
      dependencies,
      ...(Object.keys(peerDependencies).length ? { peerDependencies } : {}),
      ...(pkg.peerDependenciesMeta ? { peerDependenciesMeta: pkg.peerDependenciesMeta } : {}),
      keywords: pkg.keywords,
      ...(node ? { engines: { node } } : {}),
      main: exportDef.default,
      types: exportDef.types,
      files: Object.values(LibBuiltFile).map((file) => `./${file}`),
      exports: Object.fromEntries(['.', ...Object.keys(pkg.exports ?? {})].map((subpath) => [subpath, exportDef])),
      repository: { ...(root.repository as object), directory: workspace.relativePath },
      author: root.author,
      license: root.license,
    },
  }
}
