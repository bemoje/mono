import type { Logger } from '@bemoje/node/createLogger'
import type { RepoReport } from '../lib/repoReport'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { createRepoReport } from '../lib/repoReport'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { repoAction } from './repo'
import { vi } from 'vitest'

vi.mock('@bemoje/monorepo/getRepoRootDirpath', () => ({ getRepoRootDirpath: vi.fn(() => 'C:/repo') }))
vi.mock('../lib/repoReport', () => ({ createRepoReport: vi.fn() }))

const tool = (files: string[], config: string[]) => ({
  globs: { files: ['**/*'], config: ['x.json'] },
  files,
  config,
})

const REPORT = {
  root: 'C:/repo',
  config: {
    configFiles: { root: { eslint: ['eslint.config.ts'] }, workspace: { package: ['package.json'] } },
    semanticExtnamePrefixes: { d: 'declarations', test: 'vitest test suite' },
    tools: {
      eslint: { ignoredBy: ['.gitignore', '.eslintignore'] },
      prettier: { ignoredBy: ['.gitignore'] },
      knip: { ignoredBy: [] },
      vitest: {
        tests: { include: ['src/**/*.test.ts'], exclude: ['apps/playground'] },
        coverage: { include: ['src/**/*.ts'], exclude: [] },
      },
    },
    devkit: { templates: { files: { tsup: ['a', 'b', ''] }, commands: { openFileInIDE: 'idea {{filepath}}' } } },
  },
  configFileNames: {
    package: { root: ['package.json'], workspace: ['package.json'] },
    repo: { root: ['repo.config.ts'], workspace: [] },
    eslint: { root: ['eslint.config.ts'], workspace: [] },
  },
  configFiles: {
    package: ['package.json', 'libs/a/package.json'],
    repo: ['repo.config.ts'],
    eslint: ['eslint.config.ts'],
  },
  workspaces: [
    { path: 'libs/a', name: '@x/a', kind: 'lib' },
    { path: 'scripts', name: 'scripts', kind: null },
  ],
  ignored: { '.gitignore': ['**/dist/**'], '.eslintignore': [] },
  testReads: { 'src/a.test.ts': ['**/*'] },
  tools: {
    eslint: tool(['src/a.ts', 'src/a.test.ts'], ['eslint.config.ts']),
    prettier: tool(['src/a.ts'], []),
    knip: tool([], []),
    typescript: tool(['src/a.ts'], ['tsconfig.json']),
    tests: tool(['src/a.test.ts'], []),
  },
  problems: [],
} as unknown as RepoReport

describe(repoAction.name, () => {
  const logger = { error: vi.fn(), warn: vi.fn() } as unknown as Logger
  let printed: string[]
  beforeEach(() => {
    printed = []
    vi.mocked(logger.warn).mockClear()
    vi.spyOn(console, 'log').mockImplementation((line: string) => void printed.push(line))
    vi.mocked(createRepoReport).mockResolvedValue(REPORT)
  })
  afterEach(() => {
    process.exitCode = undefined
    vi.restoreAllMocks()
  })

  it('should print what repo.config.ts declares, what follows from it, and the number of files of each tool', async () => {
    await repoAction({}, { logger })
    expect(createRepoReport).toHaveBeenCalledWith('C:/repo')
    expect(printed).toEqual([
      'repo.config.ts of C:/repo',
      '',
      'Config files, by what they configure: in the root | in each workspace',
      '  package   package.json | package.json',
      '  repo      repo.config.ts',
      '  eslint    eslint.config.ts',
      'Ignore files, by the tools that honour them',
      '  .gitignore      eslint prettier',
      '  .eslintignore   eslint',
      'Semantic extname prefixes',
      '  .d.      declarations',
      '  .test.   vitest test suite',
      'Tests      src/**/*.test.ts !apps/playground',
      'Coverage   src/**/*.ts',
      'devkit, where it differs from its built-in settings',
      '  templates.files.tsup               3 lines',
      '  templates.commands.openFileInIDE   idea {{filepath}}',
      '',
      'Config files: 4 (--files lists them)',
      '  package   2',
      '  repo      1',
      '  eslint    1',
      'Workspaces: 2',
      '  libs/a    lib       @x/a',
      '  scripts   no kind   scripts',
      'Left out by .gitignore: 1 glob',
      '  **/dist/**',
      'Left out by .eslintignore: 0 globs',
      'Tests that say what they read without importing it: 1',
      '',
      'Files of each tool (--files lists them)',
      '  tool         files   decided by',
      '  eslint           2            1',
      '  prettier         1            0',
      '  knip             0            0',
      '  typescript       1            1',
      '  tests            1            0',
    ])
    expect(logger.warn).not.toHaveBeenCalled()
  })

  it('should warn of each problem of the config it read, in one line each, and print the report all the same', async () => {
    const problems = [
      { file: 'repo.config.ts', key: 'ignoreFiles', message: 'repo.config.ts: ignoreFiles is unknown' },
    ]
    vi.mocked(createRepoReport).mockResolvedValue({ ...REPORT, problems })
    await repoAction({}, { logger })
    expect(vi.mocked(logger.warn).mock.calls).toEqual([['repo.config.ts: ignoreFiles is unknown']])
    expect(printed[0]).toBe('repo.config.ts of C:/repo')
    expect(process.exitCode).toBeUndefined()
  })

  it('should say so when devkit has only its built-in settings', async () => {
    vi.mocked(createRepoReport).mockResolvedValue({ ...REPORT, config: { ...REPORT.config, devkit: undefined } })
    await repoAction({}, { logger })
    expect(printed).toContain('  nothing: every setting is the built-in one')
  })

  it('should list the config files and the files of each tool with --files', async () => {
    await repoAction({ files: true }, { logger })
    expect(printed).toContain('Config files: 4')
    expect(printed).toContain('  package   package.json libs/a/package.json')
    expect(printed.slice(printed.indexOf('Files of each tool'))).toEqual([
      'Files of each tool',
      'eslint: 2 files, from **/*',
      '  src/a.ts',
      '  src/a.test.ts',
      'eslint: 1 file decides its result, from x.json',
      '  eslint.config.ts',
      'prettier: 1 file, from **/*',
      '  src/a.ts',
      'prettier: 0 files decide its result, from x.json',
      'knip: 0 files, from **/*',
      'knip: 0 files decide its result, from x.json',
      'typescript: 1 file, from **/*',
      '  src/a.ts',
      'typescript: 1 file decides its result, from x.json',
      '  tsconfig.json',
      'tests: 1 file, from **/*',
      '  src/a.test.ts',
      'tests: 0 files decide its result, from x.json',
    ])
  })

  it('should print the report as JSON, with the number of files in place of the lists', async () => {
    await repoAction({ json: true }, { logger })
    const json = JSON.parse(printed.join('\n'))
    expect(json.config).toEqual(REPORT.config)
    expect(json.workspaces).toEqual(REPORT.workspaces)
    expect(json.configFiles).toBe(4)
    expect(json.tools.eslint).toEqual({ globs: REPORT.tools.eslint.globs, files: 2, config: 1 })
  })

  it('should print the report as JSON with every list, with --files', async () => {
    await repoAction({ json: true, files: true }, { logger })
    expect(JSON.parse(printed.join('\n'))).toEqual(REPORT)
  })

  it('should say what is missing and exit with 1 when the report cannot be made', async () => {
    vi.mocked(createRepoReport).mockRejectedValue(new Error('There is no repo.config.ts in the root of the repo'))
    await repoAction({}, { logger })
    expect(logger.error).toHaveBeenCalledWith(expect.stringContaining('There is no repo.config.ts in the root'))
    expect(printed).toEqual([])
    expect(process.exitCode).toBe(1)
  })
})
