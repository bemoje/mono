import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { createGitRepo } from '../internal/createGitRepo'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getRepoRootDirpath } from '../getRepoRootDirpath'
import { getTestsDependentOnChangesSinceLastPush } from '../getTestsDependentOnChangesSinceLastPush'
import { it } from 'vitest'
import { vi } from 'vitest'

vi.mock('../getRepoRootDirpath', () => {
  return { getRepoRootDirpath: vi.fn() }
})

describe(getTestsDependentOnChangesSinceLastPush.name, () => {
  let repo: ReturnType<typeof createGitRepo>
  const imports = new Map([
    ['libs/a/src/a.test.ts', ['libs/a/src/a.ts']],
    ['libs/a/src/b.test.ts', ['libs/a/src/b.ts']],
  ])

  beforeEach(() => {
    repo = createGitRepo({
      'package.json': { name: 'fixture', workspaces: ['libs/*'] },
      'tsconfig.json': { compilerOptions: { target: 'ESNext', module: 'ESNext', moduleResolution: 'Bundler' } },
      'libs/a/package.json': { name: '@fix/a' },
      'libs/a/src/a.ts': '',
      'libs/a/src/b.ts': '',
      'libs/a/src/a.test.ts': '',
      'libs/a/src/b.test.ts': '',
    })
    repo.commitAll()
    vi.mocked(getRepoRootDirpath).mockReturnValue(repo.root)
  })
  afterEach(() => {
    return repo.cleanup()
  })

  it('should give undefined when the branch has no upstream', async () => {
    expect(await getTestsDependentOnChangesSinceLastPush({ imports })).toBeUndefined()
  })

  it('should select the tests of the files changed since the last push, not those of the pushed commits', async () => {
    repo.write('libs/a/src/b.ts', 'pushed')
    repo.commitAll('pushed')
    repo.addUpstream()
    expect(await getTestsDependentOnChangesSinceLastPush({ imports })).toEqual([])
    repo.write('libs/a/src/a.ts', 'unpushed')
    repo.commitAll('unpushed')
    expect(await getTestsDependentOnChangesSinceLastPush({ imports, root: repo.root })).toEqual([
      'libs/a/src/a.test.ts',
    ])
  })

  it('should find the imports of the repo when none are given', async () => {
    repo.addUpstream()
    repo.write('libs/a/src/c.test.ts', 'console.log(1)\n')
    expect(await getTestsDependentOnChangesSinceLastPush()).toEqual(['libs/a/src/c.test.ts'])
  })
})
