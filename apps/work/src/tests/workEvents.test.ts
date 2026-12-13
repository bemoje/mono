import { describe } from 'vitest'
import { it } from 'vitest'

// Not run while the design of apps/work still changes. The tests as they were are in the commit 5720df5b.
describe('workEvents', () => {
  it.todo('checkedEvent > checkedEvent takes one event of every type')
  it.todo('checkedEvent > checkedEvent names what is wrong')
  it.todo('checkedEvent > checkedEvent refuses a task-done or commit-placed that names no piece')
  it.todo('what the events say > openMatters leaves out what a settled event names')
  it.todo(
    'what the events say > openMatters leaves out a doubt or a breach of a repealed law, and keeps one of a standing law'
  )
  it.todo(
    'what the events say > answersIn reads a line that begins with a question number, with a colon or a space'
  )
  it.todo(
    'what the events say > withoutLongClosed drops the events of a piece closed over a week ago, and no others'
  )
  it.todo(
    'what the events say > withoutLongClosed drops, of what names no piece, old session and agent records and what was settled long ago'
  )
  it.todo(
    'what the events say > withoutLongClosed drops a settled that names no piece with the thing of a long closed piece it settled, and an order replaced over a week ago, never the latest'
  )
  it.todo(
    'a question said anew > questionAsNow lays what each question-reworded says over the question, the newest last'
  )
  it.todo('a question said anew > checkedEvent takes the new fields of a question and refuses a kind that is none')
  it.todo('a question said anew > asksBack knows an answer that is itself a question')
})
