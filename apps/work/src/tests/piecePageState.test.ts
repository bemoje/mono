import { describe } from 'vitest'
import { it } from 'vitest'

describe('piecePageState', () => {
  it.todo('piece > should be the piece the place names, and none for one the data lacks')
  it.todo('isMissing > should hold for a piece the data lacks once the data came, and not before')
  it.todo('current > should be the selected row, the top row while none is selected, and none while a paper is')
  it.todo(
    'moveBy > should go to the next or the previous row across the tasks and the story, and stay at the ends'
  )
  it.todo('goToSection > should select the first task for t and the first story row for s')
  it.todo('showPaper > should select the design or the plan of the piece, and nothing for a piece without one')
  it.todo('askToClose > should open the close form for an open piece, and decline for a closed one')
  it.todo("copyName > should copy \"task 3\" for a task, a commit's short hash, an event's or an agent's id")
  it.todo('copyName > should copy the path of the shown paper')
  it.todo(
    'copyPath > should copy the path of the shown paper as the data gives it, and say so when the browser refuses'
  )
})
