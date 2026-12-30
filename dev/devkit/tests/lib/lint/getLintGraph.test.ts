import { describe } from 'vitest'
import { getLintGraph } from '../../../src/lib/lint/getLintGraph'
import { it } from 'vitest'

describe(getLintGraph.name, () => {
  it.todo('should count the program that runs ESLint as a global file, so that a change of it lints every file')
})
