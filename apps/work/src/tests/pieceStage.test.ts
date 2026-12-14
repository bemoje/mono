import { approvalOf } from '../pieces/ownerApprovals'
import { describe } from 'vitest'
import { it } from 'vitest'
import { owedNext } from '../pieces/pieceStage'
import { pieceStage } from '../pieces/pieceStage'

describe(pieceStage.name, () => {
  it.todo('should be closed for a closed piece, with no definition too')
  it.todo('should be no-definition for an open piece with no plan, or a plan with problems, and say them')
  it.todo('should be task 1 for a definition of one task and no commit')
  it.todo('should be task 2 once task 1 has a commit with Task: 1, or a task-done of it')
  it.todo('should be the tests right after the last task when no review is defined')
  it.todo(
    'should be the review after the last task when a Claude review is defined, done by Task: review or a task-done of the review'
  )
  it.todo('should be the owner review after the Claude review, with the number of its open question')
  it.todo('should stay at the owner review after an answer that is no yes')
  it.todo('should be the tests after the owner approved')
  it.todo(
    'should stay at the tests with a Task: tests commit and no prepush that passed after the stage before them ended'
  )
  it.todo('should stay at the tests with a prepush that passed and no Task: tests commit or task-done')
  it.todo('should not count a prepush that passed before the stage before the tests ended, nor a precommit')
  it.todo('should count a prepublish as a prepush')
  it.todo('should be ready to close when the tests are done')
  it.todo('should wait for the plan approval with four tasks, and not with three')
  it.todo('should go to task 1 of four tasks once the owner said yes to the plan')
})

describe(owedNext.name, () => {
  it.todo(
    'should say for each stage what is owed and how, with the role of the brief for a step and the question for an approval'
  )
})

describe(approvalOf.name, () => {
  it.todo('should be unasked with no question of that approval of that piece')
  it.todo('should be open while its question is not settled, with its number')
  it.todo('should be approved by an answer that begins with yes, in any case')
  it.todo('should be refused by another answer, and by a settling that is no answer')
  it.todo('should go by the newest question of the approval')
  it.todo('should not mix the approvals of the plan and of the review, nor of two pieces')
})
