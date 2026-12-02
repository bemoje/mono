import { createDependencyGraph } from '../src/deps/createDependencyGraph'
import { filterObject } from '@bemoje/object/filterObject'
import { mapMap } from '@bemoje/iter/mapMap'

const filepath = 'libs/fn/src/dethisify.ts'
// const filepath = 'libs/cli/src/lib/Command.ts'
const graph = await createDependencyGraph({ entries: [filepath] })
// console.log(graph)

console.log(
  mapMap(graph.modules, (value) =>
    value.dependencies.map((dep) =>
      filterObject(dep, (value, key) => key === 'kind' || key === 'specifier' || value === true)
    )
  )
)

console.log(graph.modules.keys().toArray().join('\n'))
