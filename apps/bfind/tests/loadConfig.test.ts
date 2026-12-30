import { describe } from 'vitest'
import { it } from 'vitest'
import { loadConfig } from '../src/loadConfig'

describe(loadConfig.name, () => {
  it.todo('should give the config when every preset can be read')
  it.todo('should fail for a preset that cannot be read, naming it')
})
