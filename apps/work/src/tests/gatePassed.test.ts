import { describe } from 'vitest'
import { it } from 'vitest'
import { recordGatePassed } from '../commands/gatePassed'

describe(recordGatePassed.name, () => {
  it.todo('should record gate-passed of the gate with the sha of HEAD and the branch')
  it.todo('should record no branch on a detached HEAD')
  it.todo('should throw for a word that is no gate, and when git cannot say HEAD')
})
