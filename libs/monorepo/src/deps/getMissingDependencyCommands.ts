import type { Workspace } from '../workspace/Workspace'
import { getDependencyName } from './getDependencyName'
import { getWorkspaceKind } from '../workspace/getWorkspaceKind'

/**
 * The yarn commands that add to a workspace's package.json what its files import and it does not list: a package with
 * the version that is installed, and a lib of the repo. A lib depends on the libs of the repo it imports, which are
 * installed beside it (`workspace:^`); an app has them as devDependencies, because it bundles them. A type-only
 * package (`@types/...`, type-fest) is a devDependency.
 *
 * @param imports - What the workspace's files import (`getImportsRecursively(...).local`): the libs of the repo, by
 * the specifier they are imported by, and the other packages with the version that is installed.
 */
export function getMissingDependencyCommands(
  workspace: Workspace,
  { internal, external }: { internal: string[]; external: Record<string, string> }
): string[] {
  const { name, packageJson } = workspace
  const isListed = (dep: string) => !!packageJson.dependencies?.[dep] || !!packageJson.devDependencies?.[dep]
  const libs = [...new Set(internal.map((dep) => getDependencyName(dep)))]
  const libCommands =
    getWorkspaceKind(workspace) === 'lib'
      ? libs.flatMap((dep) =>
          packageJson.dependencies?.[dep]
            ? []
            : [
                // yarn leaves a package where it is listed already: from devDependencies it has to be removed first
                ...(packageJson.devDependencies?.[dep] ? [`yarn workspace ${name} remove ${dep}`] : []),
                `yarn workspace ${name} add ${dep}@workspace:^`,
              ]
        )
      : libs.filter((dep) => !isListed(dep)).map((dep) => `yarn workspace ${name} add ${dep} -D`)
  return [
    ...libCommands,
    ...Object.keys(external)
      .filter((dep) => !isListed(dep))
      .map((dep) => {
        const isTypesOnly = dep.startsWith('@types/') || dep === 'type-fest'
        return `yarn workspace ${name} add ${dep}@${external[dep]}${isTypesOnly ? ' -D' : ''}`
      }),
  ]
}
