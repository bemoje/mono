import { askDueApprovals } from '../status/approvalQuestions'
import { describe } from 'vitest'
import { it } from 'vitest'
import { refreshStatus } from '../status/statusFile'

describe(askDueApprovals.name, () => {
  it.todo('should ask the owner review once when the stage reaches it, and not again while it is open')
  it.todo('should ask the plan approval of a plan of four tasks once, and none of three')
  it.todo(
    'should ask the owner review again after an answer of changes only once a commit of the piece came after it'
  )
  it.todo(
    'should ask the plan approval again after an answer of changes only once the plan paper changed after it'
  )
  it.todo('should ask nothing of a closed piece, or of a piece with no definition')
  it.todo('should ask once when another writer asked the same approval at the same moment')
})

describe(refreshStatus.name, () => {
  it.todo('should write the status with the question it just asked')
})
