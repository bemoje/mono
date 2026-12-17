import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { it } from 'vitest'
import { ts } from '../lib/ts'
import upath from 'upath'
import { vi } from 'vitest'
import { work } from '../lib/work'

vi.mock('../lib/ts', () => {
  return { ts: vi.fn() }
})

describe(work.name, () => {
  it('should run apps/work/src/main.ts with the arguments and options given', async () => {
    await work(['status'], { stdout: 'inherit' })
    expect(ts).toHaveBeenLastCalledWith('apps/work/src/main.ts', ['status'], { stdout: 'inherit' })
    await work()
    expect(ts).toHaveBeenLastCalledWith('apps/work/src/main.ts', [], {})
  })

  it('should run a file that is there', () => {
    expect(fs.existsSync(upath.join(getRepoRootDirpath(), 'apps/work/src/main.ts'))).toBe(true)
  })
})
