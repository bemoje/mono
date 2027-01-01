import { afterAll } from 'vitest'
import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { findProgramOnPathOfChild } from '../../src/internal/findProgramOnPathOfChild'
import fs from 'node:fs'
import { it } from 'vitest'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { platform } from '../../src/internal/platform'
import { vi } from 'vitest'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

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
const lower = (file: string | undefined) => {
  return file?.toLowerCase()
}

describe(findProgramOnPathOfChild.name, () => {
  afterEach(() => {
    return vi.restoreAllMocks()
  })
  afterAll(() => {
    return removeWhenFree(base)
  })

  it('should find a program on the PATH of the environment the child gets', () => {
    const env = { PATH: path.join(base, 'bin') }
    expect(lower(findProgramOnPathOfChild('tool', { env }))).toBe(lower(tool))
    expect(lower(findProgramOnPathOfChild('tool', { env, extendEnv: false }))).toBe(lower(tool))
    expect(findProgramOnPathOfChild('tool', {})).toBeUndefined()
    expect(findProgramOnPathOfChild('tool', { env: {}, extendEnv: false })).toBeUndefined()
    expect(lower(findProgramOnPathOfChild(tool, {}))).toBe(lower(tool))
    // A file with an extension that PATHEXT does not hold, as execa tries it
    expect(lower(findProgramOnPathOfChild('script.sh', { env }))).toBe(lower(script))
  })

  it('should look for a name in the directories of the PATH only, in cwd only where the PATH names it', () => {
    const cwd = path.join(base, 'here')
    const own = write(isWindows ? 'here/own.cmd' : 'here/own')
    const bin = path.join(base, 'bin')
    expect(findProgramOnPathOfChild('own', { cwd, env: { PATH: bin } })).toBeUndefined()
    // An empty directory of the PATH is not cwd
    expect(findProgramOnPathOfChild('own', { cwd, env: { PATH: `${path.delimiter}${bin}` } })).toBeUndefined()
    expect(lower(findProgramOnPathOfChild('own', { cwd, env: { PATH: `${bin}${path.delimiter}.` } }))).toBe(
      lower(own)
    )
    // A path is taken from cwd
    expect(lower(findProgramOnPathOfChild('./own', { cwd }))).toBe(lower(own))
  })

  it('should take a directory of the PATH in quotes, and a name with a colon as a path, on Windows only', () => {
    const env = { PATH: `"${path.join(base, 'bin')}"` }
    vi.spyOn(platform, 'isWindows').mockReturnValue(false)
    expect(findProgramOnPathOfChild('tool', { env })).toBeUndefined()
    vi.mocked(platform.isWindows).mockReturnValue(true)
    expect(lower(findProgramOnPathOfChild('tool', { env }))).toBe(lower(tool))
    expect(findProgramOnPathOfChild('x:tool', { env })).toBeUndefined()
  })

  it('should find a program of node_modules/.bin from cwd or localDir up with preferLocal', () => {
    const cwd = path.join(base, 'repo')
    expect(findProgramOnPathOfChild('local', { cwd })).toBeUndefined()
    expect(lower(findProgramOnPathOfChild('local', { cwd, preferLocal: true }))).toBe(lower(local))
    expect(lower(findProgramOnPathOfChild('local', { cwd: pathToFileURL(cwd), preferLocal: true }))).toBe(
      lower(local)
    )
    expect(lower(findProgramOnPathOfChild('local', { preferLocal: true, localDir: pathToFileURL(cwd) }))).toBe(
      lower(local)
    )
  })

  it('should take PATH by its name in any case on Windows only', () => {
    vi.spyOn(platform, 'isWindows').mockReturnValue(false)
    const env = { Path: path.join(base, 'bin') }
    expect(findProgramOnPathOfChild(isWindows ? 'tool.cmd' : 'tool', { env, extendEnv: false })).toBeUndefined()
    vi.mocked(platform.isWindows).mockReturnValue(true)
    expect(lower(findProgramOnPathOfChild(isWindows ? 'tool.cmd' : 'tool', { env, extendEnv: false }))).toBe(
      lower(tool)
    )
  })
})
