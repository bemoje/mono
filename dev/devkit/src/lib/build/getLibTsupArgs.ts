import type { PackageJson } from 'type-fest'
import { builtinModules } from 'node:module'
import { getLibBundleExternals } from './getLibBundleExternals'
import { getLibEntries } from '../../repo/exports/getLibEntries'

/**
 * The arguments of tsup for the build of a lib that say what it bundles: its entries, a file each; and what stays out,
 * its dependencies and node's own modules by their node: name.
 */
export function getLibTsupArgs(packageJson: PackageJson, rootPackageJson: PackageJson): string[] {
  const entryArgs = getLibEntries(packageJson).map(({ name, source }) => {
    return `--entry.${name}=${source}`
  })
  // The declaration build of tsup knows some modules of node only by their name
  // without `node:`: it looks for the other among the installed packages, and
  // fails on a type that a lib imports from it.
  const nodeModules = builtinModules.map((name) => {
    return name.startsWith('node:') ? name : `node:${name}`
  })
  const externalArgs = [
    ...getLibBundleExternals(packageJson, rootPackageJson).flatMap((dep) => {
      return [dep, `${dep}/*`]
    }),
    ...nodeModules,
  ].map((dep) => {
    return `--external=${dep}`
  })
  return [...entryArgs, ...externalArgs]
}
