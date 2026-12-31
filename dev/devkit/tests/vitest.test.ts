import { describe } from 'vitest'
import { findLinks } from '../../../yarn.plugin.ts'
import { it } from 'vitest'

// What starts vitest does its work as it is loaded: tested is what it asks
describe(findLinks.name, () => {
  it.todo('should find a link where vitest writes, which keeps vitest from starting')
  it.todo('should find none where no directory of what vitest writes is a link')
})
