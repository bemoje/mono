import { describe } from 'vitest'
import { isGateRunning } from '../gates/gateRuns'
import { isProcessAlive } from '../gates/processAlive'
import { it } from 'vitest'
import { readGateRuns } from '../database/gateRunsTable'
import { saveGateEnd } from '../database/gateRunsTable'
import { saveGateStartAndPrune } from '../database/gateRunsTable'
import { siteGatesOf } from '../gates/gateRuns'

describe(isGateRunning.name, () => {
  it.todo('should be running while not ended, its process alive and started less than GATE_RUN_MAX_MS ago')
  it.todo('should not be running once ended, whatever its process')
  it.todo('should not be running when its process is gone before it ended')
  it.todo('should not be running at GATE_RUN_MAX_MS after its start, its process alive or not')
})

describe(siteGatesOf.name, () => {
  it.todo('should list the runs running, oldest first, with their checkout from the main checkout and . for it')
  it.todo('should give a checkout outside the main checkout by its folder name, never an absolute path')
  it.todo('should give the run that ended last as ended, passed by exit code 0 and failed by any other')
  it.todo('should give a run ended with no exit code, or not ended with its process gone, as stopped')
  it.todo('should give no ended run when a run started after it ended')
  it.todo('should leave out the branch on a detached HEAD')
  it.todo('should give nothing running and no ended run of no runs')
})

describe(saveGateStartAndPrune.name, () => {
  it.todo('should insert the start of a run and give its seq')
  it.todo('should delete every ended run, every run whose process is gone and every run past the bound')
  it.todo('should keep each run running, of the same checkout as of another')
})

describe(saveGateEnd.name, () => {
  it.todo('should save the end of a run with its exit code, and with none when a signal ended it')
  it.todo('should leave the runs as they are when the run was deleted since')
})

describe(readGateRuns.name, () => {
  it.todo('should give no runs and make no database when there is none')
})

describe(isProcessAlive.name, () => {
  it.todo('should be alive when signal 0 reaches the process, and when it is refused with EPERM')
  it.todo('should not be alive for ESRCH, and throw for any other error')
})
