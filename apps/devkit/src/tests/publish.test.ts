import { publishAction } from '../commands/publish'
import { describe } from 'vitest'
import { it } from 'vitest'

describe(publishAction.name, () => {
  it.todo('should skip a private workspace and one whose version is on npm')
  it.todo('should refuse a workspace that depends on a private one')
  it.todo('should refuse while version bumps are pending')
  it.todo('should refuse without an npm token')
  it.todo('should publish the dependencies of a workspace first')
  it.todo('should stop after a failure')
})
