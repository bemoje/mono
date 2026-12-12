import { CheckFailedError } from '../lib/CheckFailedError'
import type { LibExportTsDoc } from '@bemoje/monorepo/LibExportTsDoc'
import type { Logger } from '@bemoje/node/Logger'
import { afterEach } from 'vitest'
import { checkLibsTsDoc } from '@bemoje/monorepo/checkLibsTsDoc'
import { checkTsdoc } from '../commands/missing_tsdoc_files'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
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

const found = (notDocumented: string[], notInDedicatedFile: string[]) => {
  return vi.mocked(checkLibsTsDoc).mockReturnValue({
    exports: [exported('one', 'Does one.'), exported('two')],
    notDocumented,
    notInDedicatedFile,
  })
}

describe(checkTsdoc.name, () => {
  const lines: string[] = []
  const logger = {
    info: (...args: unknown[]) => {
      return lines.push(`INFO ${args.join(' ')}`)
    },
    error: (...args: unknown[]) => {
      return lines.push(`ERROR ${args.join(' ')}`)
    },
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

  it('should say both when both are found, after it printed each', async () => {
    found(['libs/a/src/two.ts'], ['libs/a => three.ts'])
    await expect(checkTsdoc(logger)).rejects.toMatchObject({
      message: '1 named exports missing TSDoc in libs.\n1 named exports without dedicated files.',
    })
    expect(lines).toEqual([
      'ERROR 1 named exports missing TSDoc in libs:',
      'ERROR  libs/a/src/two.ts',
      'ERROR 1 named exports without dedicated files:',
      'ERROR   libs/a => three.ts',
      'INFO 1 TSDoc summaries parsed in libs.',
    ])
  })
})
