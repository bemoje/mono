import { STEP_MARKS_VARIABLE } from '@bemoje/devkit/src/lib/steps/stepMarks'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { limitMsOfStep } from '@bemoje/devkit/src/lib/steps/limitMsOfStep'
import { readStepMark } from '@bemoje/devkit/src/lib/steps/stepMarks'
import { runInstallStep } from '../../src/commands/gateInstall'
import { vi } from 'vitest'

describe(runInstallStep.name, () => {
  const written: string[] = []
  let exitCode: typeof process.exitCode

  beforeEach(() => {
    written.length = 0
    exitCode = process.exitCode
    vi.stubEnv(STEP_MARKS_VARIABLE, '1')
    vi.spyOn(process.stdout, 'write').mockImplementation((chunk) => {
      written.push(String(chunk))
      return true
    })
  })

  afterEach(() => {
    process.exitCode = exitCode
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  const marks = () => {
    return written.flatMap((text) => {
      return readStepMark(text).mark ?? []
    })
  }

  it('should run yarn install as the step install, marked with its limit in a gate', async () => {
    const install = vi.fn(async () => {
      return 0
    })
    await runInstallStep([], install)
    expect(install).toHaveBeenCalledExactlyOnceWith([])
    expect(marks()).toEqual([
      { step: 'install', state: 'started', limitMs: limitMsOfStep('install') },
      { step: 'install', state: 'passed', seconds: expect.any(Number) },
    ])
  })

  it('should hand --check-cache to yarn, and end with its exit code, the step failed when it is not 0', async () => {
    const install = vi.fn(async () => {
      return 3
    })
    await runInstallStep(['--check-cache'], install)
    expect(install).toHaveBeenCalledExactlyOnceWith(['--check-cache'])
    expect(process.exitCode).toBe(3)
    expect(marks()).toMatchObject([
      { step: 'install --check-cache', state: 'started' },
      { step: 'install --check-cache', state: 'failed' },
    ])
  })
})
