import type { PackageJson } from '@bemoje/types/PackageJson'

/**
 * The packages that the bundle of a lib leaves out and imports, because they are installed beside it: its
 * dependencies, among them the libs of the repo that it uses, its peer dependencies, and the dependencies of the root
 * package.json. Not the `@types` packages and not type-fest, whose types the declaration file takes in.
 */
export function getLibBundleExternals(packageJson: PackageJson, rootPackageJson: PackageJson): string[] {
  return [
    ...new Set(
      Object.keys({
        ...rootPackageJson.dependencies,
        ...packageJson.dependencies,
        ...packageJson.peerDependencies,
      })
    ),
  ].filter((name) => !name.startsWith('@types/') && name !== 'type-fest')
}
