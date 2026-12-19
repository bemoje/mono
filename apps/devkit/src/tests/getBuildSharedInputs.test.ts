import { getBuildSharedInputs } from '../lib/getBuildSharedInputs'
import { describe } from 'vitest'
import { it } from 'vitest'

describe(getBuildSharedInputs.name, () => {
  it.todo('should include the build commands, the root tsconfigs, package.json and the lockfile')
})
