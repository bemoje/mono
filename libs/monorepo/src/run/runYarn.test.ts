import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import cp from 'node:child_process'
import crossSpawn from 'cross-spawn'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import os from 'node:os'
import { runYarn } from './runYarn'
import upath from 'upath'
import { vi } from 'vitest'

describe(runYarn.name, () => {
  const corepackRoot = process.env.COREPACK_ROOT
  const restoreCorepackRoot = () => {
    if (corepackRoot === undefined) {
      delete process.env.COREPACK_ROOT
    } else {
      process.env.COREPACK_ROOT = corepackRoot
    }
  }

  afterEach(() => {
    vi.restoreAllMocks()
    restoreCorepackRoot()
  })

  describe('started by corepack', () => {
    beforeEach(() => {
      vi.spyOn(crossSpawn, 'sync').mockReturnValue({ status: 3 } as never)
      process.env.COREPACK_ROOT = '/corepack'
    })

    it("should run the JavaScript file of corepack's yarn with this node, and return its exit code", () => {
      expect(runYarn(['workspace', 'a b', 'run', 'build'], { cwd: '/repo' })).toBe(3)
      expect(crossSpawn.sync).toHaveBeenCalledWith(
        process.execPath,
        [upath.join('/corepack', 'dist', 'yarn.js'), 'workspace', 'a b', 'run', 'build'],
        { cwd: '/repo', stdio: 'inherit' }
      )
    })

    it('should give 1 for a yarn that was ended by a signal, and throw if yarn cannot be started', () => {
      vi.mocked(crossSpawn.sync).mockReturnValueOnce({ status: null } as never)
      expect(runYarn(['install'])).toBe(1)
      vi.mocked(crossSpawn.sync).mockReturnValueOnce({ error: new Error('ENOENT') } as never)
      expect(() => runYarn(['install'])).toThrow('ENOENT')
    })

    it('should start node itself, with no shell between: each argument reaches yarn as it is', () => {
      vi.mocked(crossSpawn.sync).mockRestore()
      const spawnSync = vi.spyOn(cp, 'spawnSync').mockReturnValue({ status: 0 } as never)
      expect(runYarn(['run', 'a&b', '50%'])).toBe(0)
      expect(spawnSync.mock.calls[0].slice(0, 2)).toEqual([
        process.execPath,
        [upath.join('/corepack', 'dist', 'yarn.js'), 'run', 'a&b', '50%'],
      ])
    })
  })

  describe('not started by corepack', () => {
    beforeEach(() => {
      delete process.env.COREPACK_ROOT
    })

    it('should run the yarn on the PATH, and give it each argument as it is, also on Windows', () => {
      // A yarn of its own on the PATH, which writes the arguments it gets to a file. On Windows it is a .cmd file,
      // which only a shell can start: the arguments go through that shell.
      const dir = fs.mkdtempSync(upath.join(os.tmpdir(), 'run-yarn-'))
      const out = upath.join(dir, 'args.json')
      const script = upath.join(dir, 'yarn.cjs')
      fs.writeFileSync(
        script,
        `require('fs').writeFileSync(${JSON.stringify(out)}, JSON.stringify(process.argv.slice(2)))`
      )
      if (process.platform === 'win32') {
        fs.writeFileSync(upath.join(dir, 'yarn.cmd'), `@"${process.execPath}" "${script}" %*\r\n`)
      } else {
        fs.writeFileSync(upath.join(dir, 'yarn'), `#!/bin/sh\nexec "${process.execPath}" "${script}" "$@"\n`, {
          mode: 0o755,
        })
      }
      const path = process.env.PATH
      process.env.PATH = `${upath.toUnix(dir)}${upath.delimiter}${path}`
      const args = ['run', 'with space', 'with "quotes"', 'a&b|c', 'C:\\dir\\', '@scope/{a,b}', '50%']
      try {
        expect(runYarn(args, { stdio: 'pipe' })).toBe(0)
        expect(fs.readJsonSync(out)).toEqual(args)
      } finally {
        process.env.PATH = path
        fs.removeSync(dir)
      }
    })

    it('should throw if yarn cannot be started', () => {
      vi.spyOn(crossSpawn, 'sync').mockReturnValue({ error: new Error('ENOENT') } as never)
      expect(() => runYarn(['install'])).toThrow('ENOENT')
    })
  })
})
