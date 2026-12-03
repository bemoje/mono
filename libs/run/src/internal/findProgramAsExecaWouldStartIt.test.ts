import { afterAll } from 'vitest'
import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import findProgramAsExecaWouldStartIt from './findProgramAsExecaWouldStartIt'
import fs from 'node:fs'
import { it } from 'vitest'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import platform from './platform'
import { vi } from 'vitest'

const isWindows = process.platform === 'win32'
const base = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'find-program-')))
const write = (file: string) => {
  fs.mkdirSync(path.dirname(path.join(base, file)), { recursive: true })
  fs.writeFileSync(path.join(base, file), '#!/bin/sh\n', { mode: 0o755 })
  return path.join(base, file)
}
const tool = write(isWindows ? 'bin/tool.cmd' : 'bin/tool')
const local = write(isWindows ? 'repo/node_modules/.bin/local.cmd' : 'repo/node_modules/.bin/local')
const script = write('bin/script.sh')
// Windows gives the extension in the case of PATHEXT
const lower = (file: string | undefined) => file?.toLowerCase()

describe(findProgramAsExecaWouldStartIt.name, () => {
  afterEach(() => vi.restoreAllMocks())
  afterAll(() => fs.rmSync(base, { recursive: true, force: true }))

  it('should find a program on the PATH of the environment the child gets', () => {
    const env = { PATH: path.join(base, 'bin') }
    expect(lower(findProgramAsExecaWouldStartIt('tool', { env }))).toBe(lower(tool))
    expect(lower(findProgramAsExecaWouldStartIt('tool', { env, extendEnv: false }))).toBe(lower(tool))
    expect(findProgramAsExecaWouldStartIt('tool', {})).toBeUndefined()
    expect(findProgramAsExecaWouldStartIt('tool', { env: {}, extendEnv: false })).toBeUndefined()
    expect(lower(findProgramAsExecaWouldStartIt(tool, {}))).toBe(lower(tool))
    // A file with an extension that PATHEXT does not hold, as execa tries it
    expect(lower(findProgramAsExecaWouldStartIt('script.sh', { env }))).toBe(lower(script))
  })

  it('should find a program of node_modules/.bin from cwd or localDir up with preferLocal', () => {
    const cwd = path.join(base, 'repo')
    expect(findProgramAsExecaWouldStartIt('local', { cwd })).toBeUndefined()
    expect(lower(findProgramAsExecaWouldStartIt('local', { cwd: pathToFileURL(cwd), preferLocal: true }))).toBe(
      lower(local)
    )
    expect(
      lower(findProgramAsExecaWouldStartIt('local', { preferLocal: true, localDir: pathToFileURL(cwd) }))
    ).toBe(lower(local))
  })

  it('should take PATH by its name in any case on Windows only', () => {
    vi.spyOn(platform, 'isWindows').mockReturnValue(false)
    const env = { Path: path.join(base, 'bin') }
    expect(
      findProgramAsExecaWouldStartIt(isWindows ? 'tool.cmd' : 'tool', { env, extendEnv: false })
    ).toBeUndefined()
    vi.mocked(platform.isWindows).mockReturnValue(true)
    expect(lower(findProgramAsExecaWouldStartIt(isWindows ? 'tool.cmd' : 'tool', { env, extendEnv: false }))).toBe(
      lower(tool)
    )
  })
})
