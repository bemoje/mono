import repo from '../../../../../repo.config.ts'
import type { LibSideEffectEntry } from '../../repo/exports/LibSideEffectEntry'
import type { PackageJson } from '@bemoje/types/PackageJson'
import { builtinModules } from 'node:module'
import { getLibBundleExternals } from './getLibBundleExternals'
import upath from 'upath'

/**
 * The arguments of tsup for the build of a lib that say what it bundles: its entries, the index and each side-effect
 * entry, which the plugin of the base tsup config lets import the lib only from the index; and what stays out, its
 * dependencies (`getLibBundleExternals`) and node's own modules by their node: name.
 */
export function getLibTsupArgs(
  packageJson: PackageJson,
  rootPackageJson: PackageJson,
  sideEffectEntries: readonly LibSideEffectEntry[]
): string[] {
  const entryArgs = [
    {
      name: upath.basename(repo.libBuild.code, '.js'),
      source: upath.join(repo.workspace.src, repo.workspace.entry.lib),
    },
    ...sideEffectEntries,
  ].map(({ name, source }) => {
    return `--entry.${name}=${source}`
  })
  // The declaration build of tsup knows `util` as a module of node but not `node:util`: it looks for that one among the
  // installed packages, and fails on a type that a lib imports from it.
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
