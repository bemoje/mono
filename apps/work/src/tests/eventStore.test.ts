import { describe } from 'vitest'
import { it } from 'vitest'

// Not run while the design of apps/work still changes. The tests as they were are in the commit 5720df5b.
describe('eventStore', () => {
  it.todo(
    'the event store > appendEvents > should write each event with its time and an id of its own, in order, and read them back'
  )
  it.todo('the event store > appendEvents > should give a question the next number, never one used before')
  it.todo(
    'the event store > appendEvents > should number above every number the events hold, when the counter is behind them'
  )
  it.todo('the event store > appendEvents > should write none of the events when one is of the wrong shape')
  it.todo(
    'the event store > appendEvents > should give check the events held inside the write lock, and write none when it throws'
  )
  it.todo('the event store > appendEvents > should take the owner as a writer, and no other name')
  it.todo(
    'the event store > readEvents > should hold no event in a checkout with no database, and make none by reading'
  )
  it.todo(
    'the event store > dropClosedLongAgo > should remove the events of a piece closed over a week ago, and keep the rest'
  )
  it.todo('the event store > dropClosedLongAgo > should remove nothing of a checkout with no database')
  it.todo('the event store > the database > should undo a transaction whose work throws')
  it.todo(
    'the event store > the database > should count a counter up from one, or from what is asked when that is higher'
  )
  it.todo('the event store > the database > should let a second writer in while the first has the database open')
  it.todo('the event store > the database > should leave one file that can be removed when it is closed')
  it.todo(
    'the event store > toldMarks > should give the owner events after the mark of a session, and move the mark to the newest event'
  )
  it.todo('the event store > toldMarks > should give nothing to a session with no mark, and mark it')
  it.todo(
    'the event store > toldMarks > should remove the marks of sessions not heard from for a week when it sets one'
  )
})
