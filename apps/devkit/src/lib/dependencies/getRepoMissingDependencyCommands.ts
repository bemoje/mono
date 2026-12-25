import { IsPlayground } from '@bemoje/monorepo/IsPlayground'
import type { ProgramCall } from '@bemoje/monorepo/ProgramCall'
import { createDependencyGraph } from '@bemoje/monorepo/createDependencyGraph'
import fs from 'fs-extra'
import { getImportsRecursively } from '@bemoje/monorepo/getImportsRecursively'
import { getMissingDependencyCommands } from './getMissingDependencyCommands'
import { getPackageManager } from '@bemoje/monorepo/getPackageManager'

/**
 * The commands of the package manager of the repo (`getPackageManager`) that add the dependencies the workspaces miss
 * (`getMissingDependencyCommands`). It follows the imports of the entry point of each workspace in 'libs' (index.ts)
 * and 'apps' (main.ts), every one but the playground (a workspace whose package.json has the tag `playground` of
 * repo.config.ts: tried out by hand). The config is read as every command reads it: its problems are left to the
 * commands that check it. `onFound` is given each command as it is found, workspace by workspace.
 */
export async function getRepoMissingDependencyCommands(
  onFound: (command: ProgramCall) => void
): Promise<ProgramCall[]> {
  // Analyzed once for the whole repo, instead of once per workspace. Its workspaces are the ones looked at.
  const graph = await createDependencyGraph()
  const packageManager = getPackageManager()
  const isPlayground = IsPlayground()
  const commands: ProgramCall[] = []
  for (const ws of graph.workspaces) {
    if (!ws.kind || isPlayground(ws) || !fs.existsSync(ws.entryPoint)) {
      continue
    }
    const imports = await getImportsRecursively([ws.entryPoint], { graph })
    for (const command of getMissingDependencyCommands(ws, imports.local, packageManager)) {
      onFound(command)
      commands.push(command)
    }
  }
  return commands
}
