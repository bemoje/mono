import { describe } from 'vitest'
import { it } from 'vitest'

describe('usePaneWidth', () => {
  it.todo('storedWidth > should be 480 for no value, rubbish, a fraction and a value out of 320 to 4000')
  it.todo('width > should clamp the kept value to 320 and to what leaves the list 480, and keep the value')
  it.todo('begin, move, end > should follow the pointer, and store the width only when the drag ends')
  it.todo(
    'the splitter keys > should move by 24 on Left and Right, to the bounds on Home and End, only while focused'
  )
  it.todo('reset > should put the width back to 480 and store it')
})
