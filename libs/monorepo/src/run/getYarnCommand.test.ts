import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getYarnCommand } from './getYarnCommand'
import { it } from 'vitest'
import upath from 'upath'

describe(getYarnCommand.name, () => {
  const corepackRoot = process.env.COREPACK_ROOT
  afterEach(() => {
    if (corepackRoot === undefined) {
      delete process.env.COREPACK_ROOT
    } else {
      process.env.COREPACK_ROOT = corepackRoot
    }
  })

  it("should run the JavaScript file of corepack's yarn with this node when corepack started this", () => {
    process.env.COREPACK_ROOT = '/corepack'
    expect(getYarnCommand(['workspace', 'a b', 'run', 'build'])).toEqual({
      command: process.execPath,
      args: [upath.join('/corepack', 'dist', 'yarn.js'), 'workspace', 'a b', 'run', 'build'],
    })
  })

  it('should run the yarn on the PATH otherwise', () => {
    delete process.env.COREPACK_ROOT
    expect(getYarnCommand(['install', '--immutable'])).toEqual({
      command: 'yarn',
      args: ['install', '--immutable'],
    })
  })
})
