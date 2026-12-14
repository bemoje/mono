import { approvalOf } from '../pieces/ownerApprovals'
import { describe } from 'vitest'
import { it } from 'vitest'
import { owedNext } from '../pieces/pieceStage'
import { pieceStage } from '../pieces/pieceStage'

describe(pieceStage.name, () => {
  it.todo(
    'should be closed for a closed piece, else no-definition with the problems of its plan, or that it has none'
  )
  it.todo('should go through the tasks in order, each done by its Task: N commit or a task-done')
  it.todo("should wait for the owner's yes to a plan of four tasks, not of three, and go to task 1 once given")
  it.todo(
    'should be the review after the last task when one is defined, done by Task: review or a task-done, and the tests right after the last task when none is'
  )
  it.todo(
    'should be the owner review after the Claude review, with its open question, until the owner says yes, also after an answer of changes'
  )
  it.todo(
    'should be ready to close only with a Task: tests commit or task-done and a prepush or prepublish that passed after the stage before ended, not a precommit'
  )
})

describe(owedNext.name, () => {
  it.todo(
    'should say for each stage what is owed and how, with the role of the brief for a step and the question for an approval'
  )
})

describe(approvalOf.name, () => {
  it.todo(
    'should be unasked, open with its number, approved by an answer that begins with yes in any case, refused by any other or a settling that is no answer'
  )
  it.todo('should go by the newest question of that approval of that piece only')
})
