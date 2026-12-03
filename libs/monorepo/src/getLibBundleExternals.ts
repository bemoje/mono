import type { PackageJson } from '@bemoje/types/PackageJson'

/**
 * The packages that the bundle of a lib leaves out and imports, because they are installed beside it: its
 * dependencies, among them the libs of the repo that it uses, its peer dependencies, and the dependencies of the root
 * package.json. A package that is needed only to build, such as one whose types the declaration file takes in, is a
 * devDependency, and is not among them.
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
  ]
}
