import { describe } from 'vitest'
import { it } from 'vitest'
import { stopContext } from './stopContext'

describe(stopContext.name, () => {
  it.todo('should not be stopped before stop is called')
  it.todo('should be stopped once stop is called')
  it.todo('should give each call a context of its own')
})
