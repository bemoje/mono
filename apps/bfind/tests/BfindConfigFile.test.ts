import { describe } from 'vitest'
import { it } from 'vitest'
import { BfindConfigFile } from '../src/BfindConfigFile'

describe(BfindConfigFile.name, () => {
  describe(BfindConfigFile.prototype.load.name, () => {
    it.todo('should say the line and column of what is no JSON, and how a backslash is written')
    it.todo('should say the line and column where the parser says none')
    it.todo('should fail as ever for a config that is JSON and not valid')
  })
})
