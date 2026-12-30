import type { PackageManager } from '../../repo/packages/PackageManager'
import type { ProgramCall } from '../../repo/packages/ProgramCall'
import type { Workspace } from '../../repo/workspaces/Workspace'
import { getDependencyName } from '../../repo/packages/getDependencyName'
import { isTypesPackageName } from '../../repo/packages/isTypesPackageName'

/**
 * The commands of the package manager of the repo (`PackageManager`) that add to a workspace's package.json what its
 * files import and it does not list: a package with the version that is installed, and a lib of the repo. A lib
 * depends on the libs of the repo it imports, which are installed beside it (`workspaceRange`, `workspace:^` with yarn);
 * an app has them as devDependencies, because it bundles them. A package that is needed only for its types is a
 * devDependency: one that the files import only with `import type` (`typeOnly`), and a package of DefinitelyTyped
 * (`isTypesPackageName`), which holds the types of another.
 *
 * @param imports - What the workspace's files import (`getImportsRecursively(...).local`): the libs of the repo, by
 * the specifier they are imported by, the other packages with the version that is installed, and those of them that
 * are imported only for their types.
 */
export function getMissingDependencyCommands(
  workspace: Workspace,
  {
    internal,
    external,
    typeOnly = [],
  }: { internal: string[]; external: Record<string, string>; typeOnly?: string[] },
  packageManager: PackageManager
): ProgramCall[] {
  const { name, packageJson } = workspace
  const isDependency = (dep: string) => {
    return Object.hasOwn(packageJson.dependencies ?? {}, dep)
  }
  const isDevDependency = (dep: string) => {
    return Object.hasOwn(packageJson.devDependencies ?? {}, dep)
  }
  const isListed = (dep: string) => {
    return isDependency(dep) || isDevDependency(dep)
  }
  // An import of the workspace by its own name is no dependency: ESLint reports it (`bemoje/no-self-imports`)
  const libs = [
    ...new Set(
      internal.map((dep) => {
        return getDependencyName(dep)
      })
    ),
  ].filter((dep) => {
    return dep !== name
  })
  const libCommands =
    workspace.kind === 'lib'
      ? libs.flatMap((dep) => {
          return isDependency(dep)
            ? []
            : [
                // A package manager leaves a package where it is listed already: from devDependencies it has to be
                // removed first
                ...(isDevDependency(dep) ? [packageManager.remove(name, [dep])] : []),
                packageManager.add(name, [`${dep}@${packageManager.workspaceRange}`]),
              ]
        })
      : libs
          .filter((dep) => {
            return !isListed(dep)
          })
          .map((dep) => {
            return packageManager.add(name, [dep], { dev: true })
          })
  return [
    ...libCommands,
    ...Object.keys(external)
      .filter((dep) => {
        return !isListed(dep)
      })
      .map((dep) => {
        return packageManager.add(name, [`${dep}@${external[dep]}`], {
          dev: isTypesPackageName(dep) || typeOnly.includes(dep),
        })
      }),
  ]
}
