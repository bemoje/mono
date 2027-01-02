import type Walkdir from 'walkdir'
import { assertInTempDir } from './assertInTempDir'
import { expect } from 'vitest'
import upath from 'upath'
import { vi } from 'vitest'

const TESTS_DIRPATH = `${upath.dirname(upath.toUnix(import.meta.dirname))}/`

// Vitest runs this before every test file of the repo, and it is about those of
// bfind alone
if (upath.toUnix(expect.getState().testPath ?? '').startsWith(TESTS_DIRPATH)) {
  refuseWalksOutOfTemp()
}

/**
 * Keeps a test of bfind out of the files of whoever runs it: a walk of a directory that is not in the temp directory
 * throws, so does a build in a process of its own, which no mock reaches, and there is no home directory until the
 * test makes one. A test that forgets to fails.
 */
function refuseWalksOutOfTemp(): void {
  // below a file, where no program makes it
  process.env.HOME = upath.join(import.meta.filename, 'no-home')
  vi.doMock('walkdir', async (original) => {
    const { default: walkdir } = await original<{ default: typeof Walkdir }>()
    return {
      default: (...args: Parameters<typeof walkdir>) => {
        assertInTempDir(args[0])
        return walkdir(...args)
      },
    }
  })
  vi.doMock('../../src/indexStore/startBackgroundIndex', () => {
    return {
      startBackgroundIndex: () => {
        throw new Error('A test would build the index in a process of its own: mock startBackgroundIndex.')
      },
    }
  })
}
