import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { createGitRepo } from '../internal/createGitRepo'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getRepoRootDirpath } from '../getRepoRootDirpath'
import { getTestsDependentOnChangesSinceLastCommit } from '../getTestsDependentOnChangesSinceLastCommit'
import { it } from 'vitest'
import { vi } from 'vitest'

vi.mock('../getRepoRootDirpath', () => {
  return { getRepoRootDirpath: vi.fn() }
})

describe(getTestsDependentOnChangesSinceLastCommit.name, () => {
  let repo: ReturnType<typeof createGitRepo>

  beforeEach(() => {
    repo = createGitRepo({
      'package.json': { name: 'fixture', workspaces: ['libs/*'] },
      'tsconfig.json': { compilerOptions: { target: 'ESNext', module: 'ESNext', moduleResolution: 'Bundler' } },
      'libs/a/package.json': { name: '@fix/a' },
      'libs/a/src/a.ts': 'export const a = 1\n',
      'libs/a/src/a.test.ts': "import { a } from './a'\nconsole.log(a)\n",
    })
    repo.commitAll()
    vi.mocked(getRepoRootDirpath).mockReturnValue(repo.root)
  })
  afterEach(() => {
    return repo.cleanup()
  })

  it('should select a probe test that is new and imports nothing', async () => {
    repo.write('libs/a/src/probe.test.ts', 'console.log(1)\n')
    expect(await getTestsDependentOnChangesSinceLastCommit()).toEqual(['libs/a/src/probe.test.ts'])
  })

  it('should select the tests that import a changed file, found from the imports of the repo', async () => {
    repo.write('libs/a/src/a.ts', 'export const a = 2\n')
    expect(await getTestsDependentOnChangesSinceLastCommit({ root: repo.root })).toEqual(['libs/a/src/a.test.ts'])
  })

  it('should not select the tests of the files of the last commit', async () => {
    repo.write('libs/a/src/a.ts', 'export const a = 2\n')
    repo.commitAll('last')
    expect(await getTestsDependentOnChangesSinceLastCommit()).toEqual([])
  })

  it('should use the imports given in place of those of the repo', async () => {
    repo.write('README.md', 'x')
    const imports = new Map([['libs/a/src/a.test.ts', ['README.md']]])
    expect(await getTestsDependentOnChangesSinceLastCommit({ imports })).toEqual(['libs/a/src/a.test.ts'])
  })
})
