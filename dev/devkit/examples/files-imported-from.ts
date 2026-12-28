import { createDependencyGraph } from '../src/repo/graph/createDependencyGraph'
import { getWorkspaceExports } from '../src/repo/exports/getWorkspaceExports'

const graph = await createDependencyGraph({ entries: ['libs/cli/src/index.ts'] })

const exportsOfLibs = getWorkspaceExports(graph.workspaces).filter((item) => {
  return item.workspace.name.startsWith('@bemoje/')
})
const importStatements = exportsOfLibs.map((item) => {
  return [
    item.isTypeOnly ? 'import type' : 'import', //
    `{ ${item.name} }`,
    'from',
    `'${item.workspace.name}/${item.name}'`,
  ].join(' ')
})
console.log('\n\n', importStatements.join('\n'))
