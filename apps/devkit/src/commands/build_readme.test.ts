import { CheckFailedError } from '../lib/CheckFailedError'
import type { Logger } from '@bemoje/node/Logger'
import { afterAll } from 'vitest'
import { beforeEach } from 'vitest'
import { buildReadme } from './build_readme'
import { buildReadmeAction } from './build_readme'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import os from 'node:os'
import { renderReadmes } from '../lib/renderReadmes'
import { runRepoProgram } from '@bemoje/monorepo/runRepoProgram'
import upath from 'upath'
import { vi } from 'vitest'

// A repo whose READMEs are files of a folder of its own
const root = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'build-readme-')))
vi.mock('@bemoje/monorepo/getRepoRootDirpath', () => {
  return { getRepoRootDirpath: () => root }
})
vi.mock('@bemoje/monorepo/runRepoProgram', () => {
  return { runRepoProgram: vi.fn() }
})
vi.mock('../lib/renderReadmes', () => {
  return { renderReadmes: vi.fn() }
})

// As Prettier formats a README here: the text with a line end after it
const formatted = (text: string) => `${text}\n`
const prettierFormats = () =>
  vi.mocked(runRepoProgram).mockImplementation((async (
    _name: string,
    _args: string[],
    { input }: { input: string }
  ) => {
    return { failed: false, exitCode: 0, stdout: formatted(input) }
  }) as never)
const readmes = { 'README.md': '# mono', 'libs/a/README.md': '# a' }
const write = (files: Record<string, string>) => {
  for (const [file, text] of Object.entries(files)) {
    fs.outputFileSync(upath.join(root, file), text)
  }
}
const read = (file: string) => fs.readFileSync(upath.join(root, file), 'utf8')
const logger = { log: vi.fn(), warn: vi.fn(), error: vi.fn() }

beforeEach(() => {
  vi.clearAllMocks()
  process.exitCode = undefined
  vi.mocked(renderReadmes).mockResolvedValue(new Map(Object.entries(readmes)))
  prettierFormats()
  write({ 'README.md': formatted('# mono'), 'libs/a/README.md': formatted('# a') })
})
afterAll(() => fs.removeSync(root))

describe(buildReadme.name, () => {
  it('should leave each README that is as it is written, as Prettier formats it', async () => {
    await buildReadme(logger as unknown as Logger)
    await buildReadme(logger as unknown as Logger, { isFix: false })
    expect(logger.log).not.toHaveBeenCalled()
  })

  it('should give Prettier each README as rendered, by its path from the root, in the root, and read what it gives', async () => {
    await buildReadme(logger as unknown as Logger)
    expect(runRepoProgram).toHaveBeenCalledWith('prettier', ['--stdin-filepath', 'README.md'], {
      cwd: root,
      input: '# mono',
      stripFinalNewline: false,
      reject: false,
    })
  })

  it('should write each README that is not as it is written, and name it', async () => {
    write({ 'libs/a/README.md': '# old' })
    await buildReadme(logger as unknown as Logger)
    expect(read('libs/a/README.md')).toBe(formatted('# a'))
    expect(logger.log.mock.calls).toEqual([['libs/a/README.md']])
  })

  it('should write nothing without fix, and fail naming each README that is not as it is written, and how to write it', async () => {
    write({ 'README.md': '# old', 'libs/a/README.md': '# old' })
    const result = buildReadme(logger as unknown as Logger, { isFix: false })
    await expect(result).rejects.toThrow(CheckFailedError)
    await expect(result).rejects.toThrow(
      'These READMEs are not as they are written from the template and the exports of the libs:\nREADME.md\nlibs/a/README.md\nWrite them with `yarn dk run readme --fix`, or `yarn prepush`.'
    )
    expect(read('README.md')).toBe('# old')
    expect(logger.log).not.toHaveBeenCalled()
    // Printed too: the summary of a run shows the first line of the message only
    expect(logger.error.mock.calls).toEqual([['README.md'], ['libs/a/README.md']])
  })

  it('should fail with the exit code of Prettier when Prettier cannot format a README, and print its error', async () => {
    write({ 'README.md': '# old' })
    vi.mocked(runRepoProgram).mockResolvedValue({
      failed: true,
      exitCode: 2,
      stdout: '',
      stderr: '[error] oops',
    } as never)
    const result = buildReadme(logger as unknown as Logger)
    await expect(result).rejects.toMatchObject({
      message: 'prettier could not format README.md (exit code 2).',
      exitCode: 2,
    })
    expect(logger.error).toHaveBeenCalledWith('[error] oops')
    expect(read('README.md')).toBe('# old')
  })
})

describe(buildReadmeAction.name, () => {
  it('should write the READMEs, and set the exit code of a failed check, throwing nothing', async () => {
    write({ 'README.md': '# old' })
    vi.mocked(runRepoProgram).mockResolvedValue({ failed: true, exitCode: 2, stdout: '', stderr: '' } as never)
    await expect(buildReadmeAction({}, { logger: logger as unknown as Logger })).resolves.toBeUndefined()
    expect(process.exitCode).toBe(2)
    process.exitCode = undefined
  })

  it('should throw on an error that is not a failed check', async () => {
    vi.mocked(renderReadmes).mockRejectedValue(new Error('no coverage summary'))
    await expect(buildReadmeAction({}, { logger: logger as unknown as Logger })).rejects.toThrow(
      'no coverage summary'
    )
  })
})
