import { changeListenerOf } from '../server/changeWatcher'
import { describe } from 'vitest'
import { it } from 'vitest'

describe(changeListenerOf.name, () => {
  describe('the gates', () => {
    it.todo('should tell of a change when a gate starts and when it ends: the database is written')
    it.todo('should tell of a change when the process of a run not ended dies, with no write of the database')
    it.todo('should tell of a change when a run not ended passes GATE_RUN_MAX_MS')
    it.todo('should tell of no change while the same gates run')
  })
})
