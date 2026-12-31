import { describe } from 'vitest'
import { it } from 'vitest'
import { pageMemory } from '../../src/server/pageMemory'

describe(pageMemory.name, () => {
  it.todo('should give what it kept while the stamp is the same, and make it anew for another or for none')
  it.todo('should keep nothing that was rejected, and nothing longer than ten minutes')
})
