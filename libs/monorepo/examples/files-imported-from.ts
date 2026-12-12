import { createDependencyGraph } from '../src/createDependencyGraph'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
// import { filterObject } from '@bemoje/object/filterObject'
import { getWorkspaceExports } from '../src/getWorkspaceExports'

// import { mapMap } from '@bemoje/iter/mapMap'
const repoDirpath = getRepoRootDirpath()
const filepath = 'libs/cli/src/index.ts'
// const filepath = 'libs/cli/src/lib/Command.ts'
const graph = await createDependencyGraph({
  root: repoDirpath,
  entries: [filepath],
})
// console.log('repoDirpath:', repoDirpath)d

const ws = getWorkspaceExports(graph.workspaces)
// console.log('wsExports:', ws.length)

// const libsWs = ws.filter((item) => item.workspace.origin === 'libs')
// console.log('libsWs:', libsWs.length)

const cliExps = ws.filter((item) => {
  return item.workspace.name.startsWith('@bemoje/')
})
// const cliExps = ws.filter((item) => item.workspace.name === '@bemoje/cli')
// console.dir(cliExps, { depth: null })
// console.log('cliExps:', cliExps.length)

// const cliExpFiles = cliExps.map(
//   (item) =>
//     [item.isTypeOnly ? `type ${item.name}` : item.name, upath.relative(repoDirpath, item.filepath)] as [
//       string,
//       string,
//     ]
// )

// console.log('cliExpFiles:', cliExpFiles.length)

// const cliExpsMap = new Map(cliExpFiles)
// console.log(cliExpsMap)
// console.log('repoDirpath:', repoDirpath)
// console.log('wsExports:', ws.length)
// // console.log('libsWs:', libsWs.length)
// console.log('cliExps:', cliExps.length)
// console.log('cliExpFiles:', cliExpFiles.length)
// console.log('cliExpsMap:', cliExpsMap.size)

// console.log(
//   mapMap(graph.modules, (value) =>
//     // wow
//     value.dependencies.map((dep) =>
//       filterObject(dep, (value, key) => key === 'kind' || key === 'specifier' || value === true)
//     )
//   )
// )

// console.log(graph.modules.keys().toArray().join('\n'))
const cliExpFiles = cliExps.map((item) => {
  return [
    item.isTypeOnly ? 'import type' : 'import', //
    `{ ${item.name} }`,
    'from',
    `'${item.workspace.name}/${item.name}'`,
  ].join(' ')
})
console.log('\n\n', cliExpFiles.join('\n'))
