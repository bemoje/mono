import { askDueApprovals } from '../status/approvalQuestions'
import { describe } from 'vitest'
import { it } from 'vitest'
import { refreshStatus } from '../status/statusFile'

describe(askDueApprovals.name, () => {
  it.todo(
    'should ask the owner review, and the plan approval of more than three tasks, once each when the stage reaches it'
  )
  it.todo(
    'should ask again after an answer of changes only once it changed: the review by a later commit, the plan by its paper, none when the paper is gone'
  )
  it.todo('should ask once when another writer asked the same approval at the same moment')
})

describe(refreshStatus.name, () => {
  it.todo('should write the status with the question it just asked')
})
