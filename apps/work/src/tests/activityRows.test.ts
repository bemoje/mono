import { describe } from 'vitest'
import { it } from 'vitest'

describe('activityRows', () => {
  it.todo('activityRows > should make an agent dispatch, join and every report one line, from sent to reported')
  it.todo('activityRows > should tie a foreground agent whose join comes after its report to its dispatch')
  it.todo(
    'activityRows > should fold a settled event and a reworded question into the line of the thing they name'
  )
  it.todo('activityRows > should stand a line at its last event, and a run at its first report')
  it.todo('activityRows > should lose no event: each is behind exactly one line, and each commit is a line')
  it.todo('activityRows > should show a type it does not know by its type and its first field')
  it.todo('activityRows > should keep a stable order when two lines share a time')
  it.todo('dayHeading > should name the local day Today, Yesterday, or by date, whatever its UTC date')
  it.todo('shownAs > should say an open run is at work, or quiet since its last sign')
  it.todo('fieldsOf > should list the fields of an event by their own names, a new type with no change')
})

describe('activityState', () => {
  it.todo('shown > should narrow by the chip, the piece (and none) and the words, never what is counted')
  it.todo('counts > should count every decision, whatever the filters')
  it.todo('pinSelection > should select the top line once, and keep it as lines come in above')
  it.todo('pinSelection > should give the line its own name when the address names an event behind it')
  it.todo('moveByGroup > should go to the first line of the next or the previous day')
})

describe('ActivityList', () => {
  it.todo('ActivityList > should say Nothing matches the words, and what the server holds at its end')
  it.todo('ActivityLine > should redraw only the two lines whose selection changes')
  it.todo('ActivityChips > should narrow by kind, by piece, and find as you type, Esc giving the list back')
  it.todo('EventPane > should show the event whole, each event behind a folded line, with y copying its id')
})
