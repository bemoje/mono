import type { Logger } from '@bemoje/node'
import type { Workspace } from '@bemoje/monorepo/Workspace'
import { confirmPrompt } from '@bemoje/terminal'
import cp from 'child_process'
import { createDependencyGraph } from '@bemoje/monorepo/createDependencyGraph'
import fs from 'fs-extra'
import { getImportsRecursively } from '@bemoje/monorepo/getImportsRecursively'
import { glob } from 'glob'
import { toCwdRelative } from '@bemoje/path'
import { toError } from '@bemoje/node'

/**
 * Checks for missing dependencies in the workspace and suggests commands to add them.
 * It follows the imports of the entry point of each workspace in 'libs' (index.ts) and 'apps' (main.ts).
 * If it finds any missing dependencies that are not listed in package.json, it prompts the user to run the suggested commands to add them.
 */
export async function fixMissingDependencies(
  wsPaths: string[],
  opts: { yes?: boolean; addToStaged?: boolean },
  { logger }: { logger: Logger }
) {
  const wsDirpaths = new Set(
    (wsPaths.length ? wsPaths : await glob(['apps/devkit', 'apps/package-runner', 'libs/*'])).map(toCwdRelative)
  )

  const commands = [] as string[]
  const addCommand = (cmd: string) => {
    logger.info(cmd)
    commands.push(cmd)
  }

  // Analyzed once for the whole repo, instead of once per workspace. Its workspaces are the ones looked at.
  const graph = await createDependencyGraph()

  for (const ws of graph.workspaces) {
    if (!['libs', 'apps'].includes(ws.origin) || ws.relativePath === 'apps/playground') {
      continue
    }
    if (!wsDirpaths.has(ws.relativePath)) {
      continue
    }

    const entryPoint = `${ws.relativePath}/src/${ws.origin === 'apps' ? 'main.ts' : 'index.ts'}`
    if (!fs.existsSync(entryPoint)) {
      continue
    }

    const imports = await getImportsRecursively([entryPoint], { graph })
    const addCommands = addCommandsFor(ws, imports.local)
    addCommands.forEach(addCommand)

    // The package.json that those commands change is staged after them
    if (opts.addToStaged && addCommands.length) {
      commands.push(`git add ${ws.relativePath}/package.json`)
    }
  }

  if (!commands.length) {
    return
  }

  if (opts.yes || (await confirmPrompt('Run the above commands to fix missing dependencies?'))) {
    for (const cmd of commands) {
      try {
        cp.execSync(cmd, { stdio: 'inherit' })
      } catch (error) {
        logger.error(toError(error).message)
      }
    }
  }
}

/**
 * The commands that add what the files of a workspace import and its package.json does not list: a package with the
 * version that is installed, and a lib of the repo. A lib depends on the libs it imports, which are installed beside
 * it; an app has them as devDependencies, because it bundles them.
 */
function addCommandsFor(
  { name, origin, packageJson }: Workspace,
  { internal, external }: { internal: string[]; external: Record<string, string> }
): string[] {
  const isListed = (dep: string) => !!packageJson.dependencies?.[dep] || !!packageJson.devDependencies?.[dep]
  const libs = [...new Set(internal.map((dep) => dep.split('/').slice(0, 2).join('/')))]
  const libCommands =
    origin === 'libs'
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
