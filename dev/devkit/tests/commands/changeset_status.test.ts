import type { ChangesetStatus } from '../../src/lib/changeset/ChangesetStatus'
import { afterEach } from 'vitest'
import { changesetStatusAction } from '../../src/commands/changeset_status'
import { createRunContext } from '../helpers/createRunContext'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getRepoChangesetStatus } from '../../src/lib/changeset/getRepoChangesetStatus'
import { it } from 'vitest'
import { vi } from 'vitest'

vi.mock('../../src/lib/changeset/getRepoChangesetStatus')

const privateNamed: ChangesetStatus['privateNamed'] = [
  { name: '@fix/p', changesets: [{ file: 'two.md', bump: 'minor', added: 'c2' }] },
]

const unknownNamed: ChangesetStatus['unknownNamed'] = [
  { name: '@fix/typo', changesets: [{ file: 'three.md', bump: 'patch', added: 'c3' }] },
]

function statusWith(rows: ChangesetStatus['rows'], named: Partial<ChangesetStatus> = {}) {
  vi.mocked(getRepoChangesetStatus).mockReturnValue({
    rows,
    unchanged: 0,
    releasedAt: {},
    privateNamed: [],
    unknownNamed: [],
    problems: [],
    ...named,
  })
  return { log: vi.fn(), warn: vi.fn(), error: vi.fn() }
}

describe(changesetStatusAction.name, () => {
  afterEach(() => {
    vi.resetAllMocks()
    process.exitCode = undefined
  })

  it('should fail and name the changeset file and the private workspace it names', async () => {
    const logger = statusWith([], { privateNamed })
    await changesetStatusAction(createRunContext<Parameters<typeof changesetStatusAction>[0]>({ logger }))
    expect(process.exitCode).toBe(1)
    expect(logger.log).toHaveBeenCalledWith(expect.stringContaining('two.md names @fix/p'))
  })

  it('should fail and name the changeset file and the name that no workspace has', async () => {
    const logger = statusWith([], { unknownNamed })
    await changesetStatusAction(createRunContext<Parameters<typeof changesetStatusAction>[0]>({ logger }))
    expect(process.exitCode).toBe(1)
    expect(logger.log).toHaveBeenCalledWith(expect.stringContaining('three.md names @fix/typo'))
  })

  it('should pass when no changeset names a private workspace or one that no workspace has', async () => {
    const logger = statusWith([])
    await changesetStatusAction(createRunContext<Parameters<typeof changesetStatusAction>[0]>({ logger }))
    expect(process.exitCode).toBeUndefined()
  })
})
