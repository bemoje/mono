import { describe } from 'vitest'
import { devkit } from '../lib/devkit'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { it } from 'vitest'
import { ts } from '../lib/ts'
import upath from 'upath'
import { vi } from 'vitest'

vi.mock('../lib/ts', () => {
  return { ts: vi.fn() }
})

describe(devkit.name, () => {
  it('should run apps/devkit/src/main.ts with the arguments and options given', async () => {
    await devkit(['vitest-prepush'], { stdout: 'inherit' })
    expect(ts).toHaveBeenLastCalledWith('apps/devkit/src/main.ts', ['vitest-prepush'], { stdout: 'inherit' })
    await devkit()
    expect(ts).toHaveBeenLastCalledWith('apps/devkit/src/main.ts', [], {})
  })

  it('should run a file that is there', () => {
    expect(fs.existsSync(upath.join(getRepoRootDirpath(), 'apps/devkit/src/main.ts'))).toBe(true)
  })
})
