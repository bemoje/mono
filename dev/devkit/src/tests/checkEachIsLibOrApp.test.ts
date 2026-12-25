import { checkEachIsLibOrApp } from '../repo/workspaces/checkEachIsLibOrApp'
import { describe } from 'vitest'
import { it } from 'vitest'

describe(checkEachIsLibOrApp.name, () => {
  it.todo('should refuse a dev workspace that is named, for a build and for a publish, and say why')
})
