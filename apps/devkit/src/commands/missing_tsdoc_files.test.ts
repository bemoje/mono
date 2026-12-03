import { CheckFailedError } from '../lib/CheckFailedError'
import type { LibExportTsDoc } from '@bemoje/monorepo/checkLibsTsDoc'
import type { Logger } from '@bemoje/node/createLogger'
import { afterEach } from 'vitest'
import { checkLibsTsDoc } from '@bemoje/monorepo/checkLibsTsDoc'
import { checkTsdoc } from './missing_tsdoc_files'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { missingTsdocFilesAction } from './missing_tsdoc_files'
import { vi } from 'vitest'

vi.mock('@bemoje/monorepo/checkLibsTsDoc', () => {
  return { checkLibsTsDoc: vi.fn() }
})

const exported = (name: string, summary?: string): LibExportTsDoc => {
  return {
    lib: 'a',
    name,
    filepath: `libs/a/src/${name}.ts`,
    hasOwnFile: true,
    summary,
  }
}

const found = (notDocumented: string[], notInDedicatedFile: string[]) =>
  vi.mocked(checkLibsTsDoc).mockReturnValue({
    exports: [exported('one', 'Does one.'), exported('two')],
    notDocumented,
    notInDedicatedFile,
  })

describe(checkTsdoc.name, () => {
  const lines: string[] = []
  const logger = {
    info: (...args: unknown[]) => lines.push(`INFO ${args.join(' ')}`),
    error: (...args: unknown[]) => lines.push(`ERROR ${args.join(' ')}`),
  } as unknown as Logger
  afterEach(() => {
    process.exitCode = undefined
    lines.length = 0
  })

  it('should print what it found, and resolve when nothing is missing', async () => {
    found([], [])
    await expect(checkTsdoc(logger)).resolves.toBeUndefined()
    expect(lines).toEqual([
      'INFO 0 named exports missing TSDoc in libs.',
      'INFO 0 named exports without dedicated files.',
      'INFO 1 TSDoc summaries parsed in libs.',
    ])
    expect(process.exitCode).toBeUndefined()
  })

  it('should throw when a named export is missing TSDoc, and leave the exit code alone', async () => {
    found(['libs/a/src/two.ts'], [])
    const result = checkTsdoc(logger)
    await expect(result).rejects.toThrow(CheckFailedError)
    await expect(result).rejects.toMatchObject({ message: '1 named exports missing TSDoc in libs.' })
    expect(lines).toContain('ERROR 1 named exports missing TSDoc in libs:')
    expect(lines).toContain('ERROR  libs/a/src/two.ts')
    expect(process.exitCode).toBeUndefined()
  })

  it('should throw when a named export has no file of its own', async () => {
    found([], ['libs/a => three.ts', 'libs/a => four.ts'])
    await expect(checkTsdoc(logger)).rejects.toMatchObject({ message: '2 named exports without dedicated files.' })
    expect(lines).toContain('ERROR 2 named exports without dedicated files:')
    expect(lines).toContain('ERROR   libs/a => three.ts')
    expect(process.exitCode).toBeUndefined()
  })

  it('should say both when both are found', async () => {
    found(['libs/a/src/two.ts'], ['libs/a => three.ts'])
    await expect(checkTsdoc(logger)).rejects.toMatchObject({
      message: '1 named exports missing TSDoc in libs.\n1 named exports without dedicated files.',
    })
  })
})

describe(missingTsdocFilesAction.name, () => {
  const lines: string[] = []
  const logger = {
    info: (...args: unknown[]) => lines.push(`INFO ${args.join(' ')}`),
    error: (...args: unknown[]) => lines.push(`ERROR ${args.join(' ')}`),
  } as unknown as Logger
  afterEach(() => {
    process.exitCode = undefined
    lines.length = 0
  })

  it('should print the same lines and set the exit code to 1 when the check failed, throwing nothing', async () => {
    found(['libs/a/src/two.ts'], ['libs/a => three.ts'])
    await expect(missingTsdocFilesAction({}, { logger })).resolves.toBeUndefined()
    expect(lines).toEqual([
      'ERROR 1 named exports missing TSDoc in libs:',
      'ERROR  libs/a/src/two.ts',
      'ERROR 1 named exports without dedicated files:',
      'ERROR   libs/a => three.ts',
      'INFO 1 TSDoc summaries parsed in libs.',
      'ERROR Exiting with code 1.',
    ])
    expect(process.exitCode).toBe(1)
  })

  it('should leave the exit code alone when nothing is missing', async () => {
    found([], [])
    await missingTsdocFilesAction({}, { logger })
    expect(lines).toHaveLength(3)
    expect(process.exitCode).toBeUndefined()
  })

  it('should throw on an error that is not a failed check', async () => {
    vi.mocked(checkLibsTsDoc).mockImplementation(() => {
      throw new Error('could not read the libs')
    })
    await expect(missingTsdocFilesAction({}, { logger })).rejects.toThrow('could not read the libs')
    expect(process.exitCode).toBeUndefined()
  })
})
