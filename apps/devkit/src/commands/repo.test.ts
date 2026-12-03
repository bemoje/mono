import type { Logger } from '@bemoje/node/createLogger'
import type { RepoReport } from '../lib/repoReport'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { createRepoReport } from '../lib/repoReport'
import { defineTags } from '@bemoje/tags/defineTags'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { indexTags } from '@bemoje/tags/indexTags'
import { it } from 'vitest'
import { loadRepoGlobs } from '../lib/repoGlobs'
import { loadRepoIndex } from '../lib/repoReport'
import { repoAction } from './repo'
import { repoFilesAction } from './repo'
import { repoTagsAction } from './repo'
import { vi } from 'vitest'

vi.mock('@bemoje/monorepo/getRepoRootDirpath', () => {
  return { getRepoRootDirpath: vi.fn(() => 'C:/repo') }
})
vi.mock('../lib/repoReport', () => {
  return { createRepoReport: vi.fn(), loadRepoIndex: vi.fn() }
})
vi.mock('../lib/repoGlobs', () => {
  return { loadRepoGlobs: vi.fn() }
})

const tool = (files: string[], config: string[]) => {
  return {
    query: ['ts'],
    globs: { files: ['**/*'], config: ['x.json'] },
    files,
    config,
  }
}

const tag = (
  name: string,
  files: string[],
  definition: string,
  what: string | null = null,
  isProvided = false
) => {
  return {
    name,
    what,
    definition,
    isProvided,
    readFrom: isProvided ? ['.gitignore'] : [],
    files,
  }
}

const REPORT = {
  root: 'C:/repo',
  config: {
    tags: { ts: '**/*.ts', test: { files: '**/*.test.ts', what: 'tests' } },
    tools: {
      eslint: { files: ['ts', '!ignored'], configuredBy: ['eslint', 'typescript'] },
      prettier: { files: [{ or: ['ts', 'md'] }], configuredBy: ['prettier'] },
      knip: { files: [], configuredBy: [] },
      typescript: { projects: ['tsconfig.json'], configuredBy: ['typescript'] },
      vitest: { tests: ['test', '!ignored'], coverage: ['ts', '!test'], configuredBy: ['vitest'] },
    },
    programs: {
      editor: { run: 'program', command: 'idea', args: ['--wait'] },
      npm: { run: 'ts', file: 'npm.ts' },
    },
    devkit: { templates: { files: { tsup: ['a', 'b', ''] } } },
  },
  programs: [
    { name: 'npm', program: { run: 'ts', file: 'npm.ts', args: ['-q'] }, isDeclared: true },
    { name: 'prettier', program: { run: 'bin' }, isDeclared: false },
    { name: 'changeset', program: { run: 'bin', package: '@changesets/cli' }, isDeclared: false },
    { name: 'publint', program: { run: 'package' }, isDeclared: false },
    { name: 'editor', program: { run: 'program', command: 'idea', args: ['--wait'] }, isDeclared: true },
    { name: 'tsup', program: { run: 'program' }, isDeclared: true },
  ],
  tags: [
    tag('ts', ['src/a.ts', 'src/a.test.ts'], '**/*.ts'),
    tag('test', ['src/a.test.ts'], '**/*.test.ts', 'tests'),
    tag('ignored', [], '**/dist/**', 'what .gitignore leaves out', true),
  ],
  untagged: ['LICENSE'],
  placeholders: { workspace: ['libs/a', 'apps/b'], lib: ['libs/a'], app: ['apps/b'] },
  workspaces: [
    { path: 'libs/a', name: '@x/a', kind: 'lib' },
    { path: 'tools/t', name: 't', kind: null },
  ],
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

const logger = { error: vi.fn(), warn: vi.fn() } as unknown as Logger
let printed: string[]
beforeEach(() => {
  printed = []
  vi.mocked(logger.warn).mockClear()
  vi.mocked(logger.error).mockClear()
  vi.spyOn(console, 'log').mockImplementation((line: string) => void printed.push(line))
  vi.mocked(createRepoReport).mockResolvedValue(REPORT)
})
afterEach(() => {
  process.exitCode = undefined
  vi.restoreAllMocks()
})

describe(repoAction.name, () => {
  it('should print every tag, what devkit provides, the tools, what follows, and the number of files of each tool', async () => {
    await repoAction({}, { logger })
    expect(createRepoReport).toHaveBeenCalledWith('C:/repo')
    expect(printed).toEqual([
      'repo.config.ts of C:/repo',
      '',
      'Tags: what each file is, and the number of files of the repo that have it (--files lists them)',
      '  ts     2           **/*.ts',
      '  test   1   tests   **/*.test.ts',
      'Tags that devkit provides',
      '  ignored   0   what .gitignore leaves out   **/dist/**',
      'Placeholders of a glob',
      '  <workspace>   2 folders',
      '  <lib>         1 folder',
      '  <app>         1 folder',
      'Tools: the query of their files, and the tags of their config',
      '  eslint       ts !ignored              eslint typescript',
      '  prettier     ts+md                    prettier',
      '  knip',
      '  typescript   projects tsconfig.json   typescript',
      '  vitest       test !ignored            vitest',
      '  coverage     ts !test',
      'Programs that devkit starts, and how: as repo.config.ts declares it, or the built-in way',
      '  npm         ts npm.ts -q                       declared',
      '  prettier    bin prettier of prettier           built-in',
      '  changeset   bin changeset of @changesets/cli   built-in',
      '  publint     bin publint of publint, fetched    built-in',
      '  editor      program idea --wait                declared',
      '  tsup        program tsup                       declared',
      'devkit, where it differs from its built-in settings',
      '  templates.files.tsup   3 lines',
      '',
      'Files that git holds and no tag takes: 1',
      '  LICENSE',
      'Workspaces: 2',
      '  libs/a    lib       @x/a',
      '  tools/t   no kind   t',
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
      { file: 'repo.config.ts', key: 'configFiles', message: 'repo.config.ts: configFiles is replaced' },
    ]
    vi.mocked(createRepoReport).mockResolvedValue({ ...REPORT, problems })
    await repoAction({}, { logger })
    expect(vi.mocked(logger.warn).mock.calls).toEqual([['repo.config.ts: configFiles is replaced']])
    expect(printed[0]).toBe('repo.config.ts of C:/repo')
    expect(process.exitCode).toBeUndefined()
  })

  it('should say so when devkit has only its built-in settings, and print no row of a table with none', async () => {
    vi.mocked(createRepoReport).mockResolvedValue({
      ...REPORT,
      tags: REPORT.tags.filter((one) => !one.isProvided),
      config: { ...REPORT.config, devkit: undefined },
    })
    await repoAction({}, { logger })
    expect(printed).toContain('  nothing: every setting is the built-in one')
    expect(printed[printed.indexOf('Tags that devkit provides') + 1]).toBe('Placeholders of a glob')
  })

  it('should list the files of each tag and of each tool with --files', async () => {
    await repoAction({ files: true }, { logger })
    expect(printed.slice(2, 10)).toEqual([
      'Tags: what each file is, and the number of files of the repo that have it',
      '  ts: 2 files, **/*.ts',
      '    src/a.ts',
      '    src/a.test.ts',
      '  test: 1 file, **/*.test.ts',
      '    src/a.test.ts',
      'Tags that devkit provides',
      '  ignored: 0 files, **/dist/**',
    ])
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
    expect(json.tags[0]).toEqual({ ...REPORT.tags[0], files: 2 })
    expect(json.tools.eslint).toEqual({ query: ['ts'], globs: REPORT.tools.eslint.globs, files: 2, config: 1 })
    expect(json.programs).toEqual(REPORT.programs)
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

describe('the tags of a repo, asked', () => {
  const tags = defineTags({ ts: '**/*.ts', test: '**/*.test.ts', lib: 'libs/**' })
  const problems = [{ file: 'repo.config.ts', key: 'tags.x', message: 'repo.config.ts: tags.x is wrong' }]
  beforeEach(() => {
    vi.mocked(loadRepoGlobs).mockResolvedValue({ tags: { tags }, problems } as never)
    vi.mocked(loadRepoIndex).mockResolvedValue(
      indexTags(tags, ['libs/a.ts', 'libs/a.test.ts', 'b.ts', 'README.md'])
    )
  })

  describe(repoTagsAction.name, () => {
    it('should print the tags of each file, one that is not there too, after the problems of the config', async () => {
      await repoTagsAction(['libs/a.test.ts', './new.ts', 'README.md'], {}, { logger })
      expect(printed).toEqual(['libs/a.test.ts   ts test lib', 'new.ts           ts', 'README.md        (no tag)'])
      expect(vi.mocked(logger.warn).mock.calls).toEqual([['repo.config.ts: tags.x is wrong']])
    })

    it('should print them as JSON', async () => {
      await repoTagsAction(['b.ts'], { json: true }, { logger })
      expect(JSON.parse(printed.join('\n'))).toEqual({ 'b.ts': ['ts'] })
    })

    it('should say what is missing and exit with 1 without a repo.config.ts', async () => {
      vi.mocked(loadRepoGlobs).mockRejectedValue(new Error('There is no repo.config.ts'))
      await repoTagsAction(['b.ts'], {}, { logger })
      expect(logger.error).toHaveBeenCalledWith(expect.stringContaining('There is no repo.config.ts'))
      expect(process.exitCode).toBe(1)
    })
  })

  describe(repoFilesAction.name, () => {
    it('should print the files of a query written as words, + for any of them', async () => {
      await repoFilesAction(['ts', '!test'], {}, { logger })
      expect(printed).toEqual(['libs/a.ts\nb.ts'])
      printed = []
      await repoFilesAction(['test+lib', '!nowhere'], { json: true }, { logger })
      expect(JSON.parse(printed.join('\n'))).toEqual(['libs/a.ts', 'libs/a.test.ts'])
      expect(vi.mocked(logger.warn).mock.calls).toContainEqual(['nowhere is no tag, so it selects nothing.'])
    })

    it('should say what is missing and exit with 1 without a repo.config.ts', async () => {
      vi.mocked(loadRepoIndex).mockRejectedValue(new Error('There is no repo.config.ts'))
      await repoFilesAction(['ts'], {}, { logger })
      expect(process.exitCode).toBe(1)
      expect(printed).toEqual([])
    })
  })
})
