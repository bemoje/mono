import repo from '../../../../../repo.config.ts'
import type { LibPublishedPackageJson } from './LibPublishedPackageJson'
import type { PackageJson } from '@bemoje/types/PackageJson'
import type { Workspace } from '../../repo/workspaces/Workspace'
import { getLibSideEffectEntries } from '../../repo/exports/getLibSideEffectEntries'
import { getPackageJsonPublishedFields } from './getPackageJsonPublishedFields'
import { getPublishedDependencyRange } from './getPublishedDependencyRange'
import { getTypesPackageName } from '../../repo/packages/getTypesPackageName'

/**
 * The package.json that a lib is published with. It is written from the lib's own package.json and the root
 * package.json: name, version, description, sideEffects, keywords, the dependencies and peer dependencies, and the
 * author, license and repository of the root, and, for a lib of platform node only, the node range of the root's
 * engines. Its code is in lib/, as ESM
 * only, with a declaration file. CommonJS loads it with require() on node 22.12 and later.
 *
 * It exports the package itself and the subpaths that the `exports` of the lib's package.json name (`<name>/<fn>`,
 * which `dk cleanup` writes, one for each file of the lib), and no other: the same names resolve from npm as in the
 * repo. Each of them is the whole package, since the lib is built into one file, but a side-effect entry
 * (`getLibSideEffectEntries`): it is its own built file, which imports the index, and the `sideEffects` of the
 * package names it.
 *
 * The dependencies are those of the lib's package.json, a lib of the repo with the range its `workspace:` range
 * stands for, and what the built files import from the root's dependencies. Of each dependency whose types are in
 * an `@types` package that the lib or the root lists, that package too.
 *
 * @param options.workspace - The lib.
 * @param options.imported - The packages that the built files import (`getImportedPackageNames`).
 */
export function createLibPublishedPackageJson(options: {
  workspace: Workspace
  rootPackageJson: PackageJson
  imported: string[]
}): LibPublishedPackageJson {
  const { workspace, rootPackageJson: root, imported } = options
  const pkg = getPackageJsonPublishedFields(workspace.packageJson, repo.kinds.lib) as PackageJson
  const devDependencies = workspace.packageJson.devDependencies
  const peerDependencies = pkg.peerDependencies ?? {}

  const dependencies: Record<string, string> = Object.fromEntries(
    Object.entries(pkg.dependencies ?? {}).map(([name, range]) => {
      return [name, getPublishedDependencyRange(name, range!)]
    })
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
  const exportDef = { types: `./${repo.libBuild.types}`, default: `./${repo.libBuild.code}` }
  const node = workspace.platform.platform === 'node' ? root.engines?.node : undefined
  const sideEffectEntries = getLibSideEffectEntries(pkg)
  const entryExports: Record<string, typeof exportDef> = Object.fromEntries(
    sideEffectEntries.map(({ name, code, types }) => {
      return [`./${name}`, { types: `./${types}`, default: `./${code}` }]
    })
  )

  return {
    unlisted,
    packageJson: {
      name: pkg.name,
      version: pkg.version,
      description: pkg.description,
      type: 'module',
      sideEffects: sideEffectEntries.length
        ? sideEffectEntries.map(({ code }) => {
            return `./${code}`
          })
        : pkg.sideEffects,
      publishConfig: { access: 'public' },
      dependencies,
      ...(Object.keys(peerDependencies).length ? { peerDependencies } : {}),
      ...(pkg.peerDependenciesMeta ? { peerDependenciesMeta: pkg.peerDependenciesMeta } : {}),
      keywords: pkg.keywords,
      ...(node ? { engines: { node } } : {}),
      main: exportDef.default,
      types: exportDef.types,
      files: [
        ...Object.values(repo.libBuild),
        ...sideEffectEntries.flatMap(({ code, types, sourceMap }) => {
          return [code, types, sourceMap]
        }),
      ].map((file) => {
        return `./${file}`
      }),
      exports: Object.fromEntries(
        ['.', ...Object.keys(pkg.exports ?? {})].map((subpath) => {
          return [subpath, entryExports[subpath] ?? exportDef]
        })
      ),
      repository: { ...(root.repository as object), directory: workspace.path },
      author: root.author,
      license: root.license,
    },
  }
}
