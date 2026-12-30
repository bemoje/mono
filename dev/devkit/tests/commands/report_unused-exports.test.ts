import type { UnusedExports } from '../../src/repo/exports/UnusedExports'
import { afterEach } from 'vitest'
import { createRunContext } from '../helpers/createRunContext'
import { createTestWorkspace } from '../helpers/createTestWorkspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { getUnusedExports } from '../../src/repo/exports/getUnusedExports'
import { it } from 'vitest'
import { stripVTControlCharacters } from 'node:util'
import { reportUnusedExportsAction } from '../../src/commands/report_unused-exports'
import { vi } from 'vitest'
import { findWorkspace } from '../../src/repo/workspaces/findWorkspace'

vi.mock('../../src/repo/exports/getUnusedExports')

const exported = (name: string) => {
  return { name, file: `libs/string/src/${name}.ts`, kind: 'value' as const }
}
const found = (name: string, extra: Partial<UnusedExports> = {}): UnusedExports => {
  return {
    workspace: findWorkspace(name)!,
    exportCount: 10,
    unused: [],
    deadFiles: [],
    ...extra,
  }
}

async function run(args: unknown[], opts: object = {}) {
  const logger = { log: vi.fn(), error: vi.fn() }
  await reportUnusedExportsAction(
    createRunContext<Parameters<typeof reportUnusedExportsAction>[0]>({ args, opts, logger })
  )
  return {
    printed: stripVTControlCharacters(logger.log.mock.calls.flat().join('\n')),
    errors: logger.error.mock.calls.flat().join('\n'),
  }
}

describe(reportUnusedExportsAction.name, () => {
  afterEach(() => {
    vi.resetAllMocks()
    process.exitCode = undefined
  })

  it('should be an action that gives nothing back', () => {
    expectTypeOf(reportUnusedExportsAction).returns.resolves.toBeVoid()
  })

  it('should print the two groups of a lib, whether it is published, and the counts, and exit with 0', async () => {
    vi.mocked(getUnusedExports).mockResolvedValue([
      found('string', {
        unused: [exported('strSwap')],
        deadFiles: ['libs/string/src/internal/dead.ts'],
      }),
      found('tags', { exportCount: 4 }),
    ])
    const { printed } = await run([undefined])
    expect(printed).toContain('@bemoje/string (published; 1 of 10 exports)')
    expect(printed).toMatch(
      /Imported by nothing but its own tests and the index:\s+strSwap libs\/string\/src\/strSwap\.ts/
    )
    expect(printed).not.toContain('only inside')
    expect(printed).toMatch(/dead code, for a published lib too\):\s+libs\/string\/src\/internal\/dead\.ts/)
    expect(printed).toContain('a question, not a verdict')
    expect(printed).toContain('Nothing to show in: @bemoje/tags')
    expect(printed).not.toContain('@bemoje/tags (')
    expect(printed).toMatch(
      /^1 of 2 workspaces have something to show: 1 exports imported by nothing, of 14 exports; 1 dead files\.$/m
    )
    expect(process.exitCode).toBeUndefined()
  })

  it('should call a private lib private, and give a lib by its name only that lib', async () => {
    const privateLib = createTestWorkspace('@x/private', 'libs/private', { private: true })
    vi.mocked(getUnusedExports).mockResolvedValue([
      found('string', { workspace: privateLib, unused: [exported('x')] }),
    ])
    const { printed } = await run(['string'])
    expect(printed).toContain('(private; 1 of 10 exports)')
    expect(vi.mocked(getUnusedExports).mock.calls[0][0]).toEqual([findWorkspace('string')])
    expect(printed).not.toContain('A line of a published lib')
  })

  it('should print every workspace looked at as JSON, one with nothing to show with empty lists', async () => {
    vi.mocked(getUnusedExports).mockResolvedValue([
      found('string', { unused: [exported('strSwap')] }),
      found('tags', { exportCount: 4 }),
    ])
    const { printed } = await run([undefined], { json: true })
    expect(JSON.parse(printed)).toEqual([
      {
        workspace: '@bemoje/string',
        path: 'libs/string',
        kind: 'lib',
        published: true,
        exportCount: 10,
        imported_by_nothing: [exported('strSwap')],
        dead_files: [],
      },
      {
        workspace: '@bemoje/tags',
        path: 'libs/tags',
        kind: 'lib',
        published: true,
        exportCount: 4,
        imported_by_nothing: [],
        dead_files: [],
      },
    ])
  })

  it('should print the dead files of a dev workspace, which has no exports', async () => {
    vi.mocked(getUnusedExports).mockResolvedValue([
      found('work', { exportCount: 0, deadFiles: ['dev/work/src/dead.ts'] }),
    ])
    const { printed } = await run(['work'])
    expect(printed).toContain('@bemoje/work (dev, private)')
    expect(printed).toMatch(/Files that nothing uses but its own tests \(dead code\):\s+dev\/work\/src\/dead\.ts/)
    expect(printed).not.toContain('exports)')
  })

  it('should say so when nothing is found', async () => {
    vi.mocked(getUnusedExports).mockResolvedValue([found('string')])
    const { printed } = await run([undefined])
    expect(printed).toContain('Nothing to show in: @bemoje/string')
    expect(printed).toMatch(
      /^0 of 1 workspaces have something to show: 0 exports imported by nothing, of 10 exports/m
    )
    expect(process.exitCode).toBeUndefined()
  })

  it('should fail for a name that is no lib, and name the libs', async () => {
    const { errors } = await run(['nolib'])
    expect(errors).toContain('nolib is not reported on. They are: @bemoje/')
    expect(errors).toContain('@bemoje/work')
    expect(errors).not.toContain('@bemoje/playground')
    expect(process.exitCode).toBe(1)
    expect(getUnusedExports).not.toHaveBeenCalled()
  })

  it('should fail for the playground, which is no workspace of the report', async () => {
    const { errors } = await run(['playground'])
    expect(errors).toContain('playground is not reported on')
    expect(process.exitCode).toBe(1)
  })
})
