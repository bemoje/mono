import type { OutdatedDependency } from '../../src/lib/dependencies/OutdatedDependency'
import { afterEach } from 'vitest'
import { createRunContext } from '../helpers/createRunContext'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getOutdatedDependencies } from '../../src/lib/dependencies/getOutdatedDependencies'
import { it } from 'vitest'
import { reportOutdatedAction } from '../../src/commands/report_outdated'
import { vi } from 'vitest'

vi.mock('../../src/lib/dependencies/getOutdatedDependencies')

const both: OutdatedDependency = {
  name: '@fix/both',
  installed: '1.0.0',
  wanted: '1.1.0',
  latest: '2.0.0',
  dependents: 3,
  isPublishedDependency: true,
  isInRange: true,
  isBeyondRange: true,
  highestAllowed: undefined,
  held: undefined,
}

async function run(opts: object = {}) {
  const logger = { log: vi.fn(), error: vi.fn() }
  await reportOutdatedAction(createRunContext<Parameters<typeof reportOutdatedAction>[0]>({ opts, logger }))
  return logger.log.mock.calls.flat().join('\n')
}

describe(reportOutdatedAction.name, () => {
  afterEach(() => {
    vi.resetAllMocks()
    process.exitCode = undefined
  })

  it('should list a package with a step in range and one beyond it in both groups, and pass', async () => {
    vi.mocked(getOutdatedDependencies).mockResolvedValue({ ageGateMinutes: 10_080, dependencies: [both] })
    const printed = await run()
    expect(printed).toContain('younger than 7 days')
    const [inRange, beyond] = printed.split('Beyond the range')
    expect(inRange).toMatch(/@fix\/both +1\.0\.0 +1\.1\.0 +2\.0\.0 +3 +yes/)
    expect(beyond).toMatch(/@fix\/both +1\.0\.0 +1\.1\.0 +2\.0\.0 +2\.0\.0 +3 +yes/)
    expect(process.exitCode).toBeUndefined()
  })

  it('should list a held package in the held group with why, and in no other when nothing else is offered', async () => {
    const held = {
      ...both,
      name: '@fix/held',
      isInRange: false,
      isBeyondRange: false,
      held: 'held below 25: the repo runs Node 24',
    }
    vi.mocked(getOutdatedDependencies).mockResolvedValue({ ageGateMinutes: 90, dependencies: [held] })
    const [offered, heldGroup] = (await run()).split('Held')
    expect(offered).not.toContain('@fix/held')
    expect(heldGroup).toMatch(
      /@fix\/held +1\.0\.0 +1\.1\.0 +2\.0\.0 +3 +yes +held below 25: the repo runs Node 24/
    )
    expect(process.exitCode).toBeUndefined()
  })

  it('should show the version to raise to and why the newer ones are held, beyond the range and in the held group', async () => {
    const allowed = {
      ...both,
      name: '@fix/allowed',
      isInRange: false,
      latest: '26.1.0',
      highestAllowed: '25.3.0',
      held: 'held below 26: x',
    }
    vi.mocked(getOutdatedDependencies).mockResolvedValue({ ageGateMinutes: 90, dependencies: [allowed] })
    const [, beyond, heldGroup] = (await run()).split(/Beyond the range|Held/)
    expect(beyond).toMatch(/raise to +latest/)
    expect(beyond).toMatch(/@fix\/allowed +1\.0\.0 +1\.1\.0 +25\.3\.0 +26\.1\.0 +3 +yes +held below 26: x/)
    expect(heldGroup).toMatch(/@fix\/allowed +1\.0\.0 +1\.1\.0 +26\.1\.0 +3 +yes +held below 26: x/)
  })

  it('should print every package as JSON, null where there is nothing to say', async () => {
    const missing = { ...both, name: '@fix/missing', installed: undefined }
    vi.mocked(getOutdatedDependencies).mockResolvedValue({ ageGateMinutes: 90, dependencies: [both, missing] })
    expect(JSON.parse(await run({ json: true }))).toEqual([
      { ...both, highestAllowed: null, held: null },
      { ...missing, installed: null, highestAllowed: null, held: null },
    ])
  })

  it('should pass when nothing is outdated', async () => {
    vi.mocked(getOutdatedDependencies).mockResolvedValue({ ageGateMinutes: 90, dependencies: [] })
    expect(await run()).toContain('younger than 90 minutes')
    expect(process.exitCode).toBeUndefined()
  })

  it('should fail when npm cannot be asked', async () => {
    vi.mocked(getOutdatedDependencies).mockRejectedValue(new Error('Could not ask npm'))
    await run()
    expect(process.exitCode).toBe(1)
  })
})
