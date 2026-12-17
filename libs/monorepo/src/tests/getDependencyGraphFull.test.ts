import { afterAll } from 'vitest'
import { beforeAll } from 'vitest'
import { createGitRepo } from '../internal/createGitRepo'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getDependencyGraphFull } from '../getDependencyGraphFull'
import { getRepoRootDirpath } from '../getRepoRootDirpath'
import { it } from 'vitest'
import { vi } from 'vitest'

vi.mock('../getRepoRootDirpath', () => {
  return { getRepoRootDirpath: vi.fn() }
})

describe(getDependencyGraphFull.name, () => {
  let repo: ReturnType<typeof createGitRepo>

  beforeAll(() => {
    repo = createGitRepo({
      'package.json': { name: 'fixture', workspaces: ['libs/*'] },
      'tsconfig.json': { compilerOptions: { target: 'ESNext', module: 'ESNext', moduleResolution: 'Bundler' } },
      '.gitignore': 'scratch.config.ts\n',
      'libs/a/package.json': { name: '@fix/a' },
      'libs/a/src/a.ts':
        "import type { Shape } from './shape'\nimport { b } from './b'\nexport const a: Shape = b\n",
      'libs/a/src/b.ts': 'export const b = 1\n',
      'libs/a/src/shape.ts': 'export type Shape = number\n',
      'libs/a/src/a.test.ts': "import { a } from './a'\nconsole.log(a)\n",
      'libs/a/src/lonely.test.ts': 'console.log(1)\n',
      'libs/a/vitest.config.ts': "import { a } from './src/a'\nexport default a\n",
      'scratch.config.ts': 'export default 1\n',
      'libs/a/README.md': '# a\n',
      'eslint.config.ts': "import { b } from './libs/a/src/b'\nexport default b\n",
    })
    repo.commitAll()
    vi.mocked(getRepoRootDirpath).mockReturnValue(repo.root)
  })
  afterAll(() => {
    return repo.cleanup()
  })

  it('should hold the src of every workspace, its tests and the config files of code', async () => {
    const graph = await getDependencyGraphFull(repo.root)
    expect([...graph.modules.keys()].sort()).toEqual([
      'eslint.config.ts',
      'libs/a/src/a.test.ts',
      'libs/a/src/a.ts',
      'libs/a/src/b.ts',
      'libs/a/src/lonely.test.ts',
      'libs/a/src/shape.ts',
      'libs/a/vitest.config.ts',
    ])
    expect(
      graph.modules.get('eslint.config.ts')!.dependencies.map(({ resolved }) => {
        return resolved
      })
    ).toEqual(['libs/a/src/b.ts'])
  })

  it('should hold a test that nothing imports', async () => {
    const graph = await getDependencyGraphFull(repo.root)
    expect(graph.modules.get('libs/a/src/lonely.test.ts')).toMatchObject({ dependencies: [] })
  })

  it('should hold the imports of types, marked as type only', async () => {
    const graph = await getDependencyGraphFull(repo.root)
    const dependencies = graph.modules.get('libs/a/src/a.ts')!.dependencies.map(({ resolved, typeOnly }) => {
      return { resolved, typeOnly }
    })
    expect(dependencies).toEqual(
      expect.arrayContaining([
        { resolved: 'libs/a/src/shape.ts', typeOnly: true },
        { resolved: 'libs/a/src/b.ts', typeOnly: false },
      ])
    )
  })

  it('should default to the repo root', async () => {
    const graph = await getDependencyGraphFull()
    expect(graph.root).toBe(repo.root)
  })
})
