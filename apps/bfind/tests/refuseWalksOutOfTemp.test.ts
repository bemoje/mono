import { describe } from 'vitest'
import { expect } from 'vitest'
import { getHomeDirectory } from '@bemoje/os/getHomeDirectory'
import { it } from 'vitest'
import { startBackgroundIndex } from '../src/indexStore/startBackgroundIndex'
import { testSettings } from './helpers/testSettings'
import upath from 'upath'
import { walkDirectory } from '../src/actions/buildIndex/walkDirectory'

// Each of these was forgotten here, as a test may
describe('a test of bfind', () => {
  it('should fail when it walks a directory that is not in the temp directory', async () => {
    const filter = {
      dir: () => {
        return true
      },
      file: () => {
        return true
      },
    }
    const build = { settings: testSettings(), filter, log: () => {}, fspaths: [] }
    await expect(walkDirectory(build, upath.toUnix(import.meta.dirname))).rejects.toThrow('A test would walk')
    expect(build.fspaths).toEqual([])
  })

  it('should fail when it builds the index in a process of its own', () => {
    expect(() => {
      startBackgroundIndex()
    }).toThrow('A test would build the index')
  })

  it('should have no home directory but one it makes', () => {
    expect(() => {
      return getHomeDirectory()
    }).toThrow('no-home')
  })
})
