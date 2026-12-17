import { describe } from 'vitest'
import { it } from 'vitest'
import { startWorkApp } from '../commands/start_work_app'

describe(startWorkApp.name, () => {
  it.todo('should serve the work app on the port and open the site once it listens')
  it.todo('should give up opening the site after 60 seconds without a listener')
})
