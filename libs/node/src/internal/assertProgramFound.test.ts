import { afterAll } from 'vitest'
import { afterEach } from 'vitest'
import assertProgramFound from './assertProgramFound'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import os from 'node:os'
import path from 'node:path'
import platform from './platform'
import { vi } from 'vitest'

describe(assertProgramFound.name, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'assertProgramFound-'))
  const bin = path.join(dir, 'bin dir')
  fs.mkdirSync(bin)
  fs.writeFileSync(path.join(bin, 'tool.CMD'), '')
  fs.writeFileSync(path.join(dir, 'script.ps1'), '')
  fs.mkdirSync(path.join(bin, 'folder.cmd'))
  afterAll(() => fs.rmSync(dir, { recursive: true, force: true }))
  afterEach(() => vi.restoreAllMocks())

  // The variables of this process are read too: these replace those that matter, in every case
  const env = (variables: Record<string, string | undefined>) => {
    return {
      PATH: undefined,
      Path: undefined,
      ...variables,
    }
  }

  describe('where a program is looked up by its extensions (Windows)', () => {
    beforeEach(() => vi.spyOn(platform, 'isWindows').mockReturnValue(true))

    it('should find a bare name on the PATH, with an extension of PATHEXT, also in a quoted folder', () => {
      expect(() => assertProgramFound('tool', dir, env({ PATH: `"${bin}"`, PATHEXT: '.EXE;.CMD' }))).not.toThrow()
      expect(() => assertProgramFound('tool', dir, env({ Path: `;${bin};`, PATHEXT: '.CMD' }))).not.toThrow()
    })

    it('should find a path from the folder it runs in, as it is or with an extension', () => {
      expect(() => assertProgramFound('./script.ps1', dir, env({ PATHEXT: '.CMD' }))).not.toThrow()
      expect(() => assertProgramFound('bin dir/tool', dir, env({ PATHEXT: '.CMD' }))).not.toThrow()
      expect(() => assertProgramFound(path.join(bin, 'tool.cmd'), undefined, env({}))).not.toThrow()
    })

    it('should look for the usual extensions when PATHEXT is not set', () => {
      expect(() => assertProgramFound('tool', dir, env({ PATH: bin, PATHEXT: undefined }))).not.toThrow()
    })

    it('should throw with the code ENOENT for a program that is not there', () => {
      const missing = () => assertProgramFound('tool', dir, env({ PATHEXT: '.CMD' }))
      expect(missing).toThrow('tool cannot be started: there is no such program')
      expect(missing).toThrow(expect.objectContaining({ code: 'ENOENT' }))
      // Not in the folder it runs in, by a bare name
      expect(() => assertProgramFound('script.ps1', dir, env({}))).toThrow('ENOENT')
      // Not a folder
      expect(() => assertProgramFound('folder', dir, env({ PATH: bin, PATHEXT: '.CMD' }))).toThrow('ENOENT')
      expect(() => assertProgramFound('nothing', undefined, env({ PATHEXT: '.CMD' }))).toThrow('ENOENT')
    })
  })

  it('should leave it to the system elsewhere', () => {
    vi.spyOn(platform, 'isWindows').mockReturnValue(false)
    expect(() => assertProgramFound('nothing', dir, env({}))).not.toThrow()
    expect(() => assertProgramFound('nothing')).not.toThrow()
  })
})
