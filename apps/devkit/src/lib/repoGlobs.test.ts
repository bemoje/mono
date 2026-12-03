// repo.config.ts against the repo as it is: every file it names, and every config file git holds
// @reads **/*

import { SemanticExtnamePrefix } from '@bemoje/monorepo/SemanticExtnamePrefix'
import cp from 'node:child_process'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { hasExtnamePrefix } from '@bemoje/monorepo/hasExtnamePrefix'
import { it } from 'vitest'
import { loadRepoConfig } from '@bemoje/monorepo/loadRepoConfig'
import { loadRepoGlobs } from './repoGlobs'
import { readIgnoreFileGlobs } from '@bemoje/monorepo/readIgnoreFileGlobs'
import { repoGlobsOf } from './repoGlobs'
import upath from 'upath'

/**
 * The files of the root and its dot folders that git holds and that are no config file, each with why: a config file
 * added there fails the test until it is in the list of repo.config.ts, or here.
 */
const NOT_CONFIG: Readonly<Record<string, string>> = {
  'CLAUDE.md': 'what Claude Code is told: prose for a reader, which no tool reads for its settings',
  'LICENSE': 'the licence',
  'README.md': 'documentation, written by build-readme',
  'yarn.lock': 'the state of what is installed, written by yarn: no setting',
  '.claude/commands/commit.md': 'a prompt of a slash command',
  '.claude/commands/release.md': 'a prompt of a slash command',
  '.changeset/README.md': 'documentation of the changesets folder',
}

/** The globs of the tasks of this repo, made from its repo.config.ts and the files it names. */
describe(loadRepoGlobs.name, () => {
  const root = getRepoRootDirpath()
  const not = (file: string) => readIgnoreFileGlobs(upath.join(root, file)).map((glob) => `!${glob}`)
  const git = (args: string[], input?: string) =>
    cp
      .spawnSync('git', args, { cwd: root, encoding: 'utf8', input, maxBuffer: 256 * 1024 * 1024 })
      .stdout.split('\0')
      .filter(Boolean)
  const filesOfGit = () => {
    const listed = git(['ls-files', '-z', '--cached', '--others', '--exclude-standard'])
    const ignored = new Set(git(['check-ignore', '--no-index', '--stdin', '-z'], listed.join('\0')))
    return listed.filter((file) => !ignored.has(file) && fs.existsSync(upath.join(root, file)))
  }

  it('should not give the globs of a root before they are made, and then the same each time', async () => {
    expect(() => repoGlobsOf('C:/nowhere')).toThrow('are made when a run starts (loadRepoGlobs), and were not')
    const globs = await loadRepoGlobs(root)
    expect(await loadRepoGlobs(root)).toBe(globs)
    expect(repoGlobsOf(root)).toBe(globs)
  })

  it('should give each tool its files without what its ignore files leave out, and what decides its result', async () => {
    const { config, configFiles, eslint, knip, ignored, gitIgnored, notTests } = await loadRepoGlobs(root)
    const { tools } = await loadRepoConfig(root)
    expect(config.tools).toEqual(tools)
    expect(ignored).toEqual({
      git: readIgnoreFileGlobs(upath.join(root, '.gitignore')),
      prettier: readIgnoreFileGlobs(upath.join(root, '.prettierignore')),
    })
    expect(gitIgnored).toEqual(not('.gitignore'))
    expect(notTests).toEqual(tools.vitest.tests.include.map((glob) => `!${glob}`))
    expect(eslint.files).toEqual([
      ...tools.eslint.files,
      ...new Set([...not('.gitignore'), ...not('.prettierignore')]),
    ])
    expect(eslint.config).toEqual([
      ...new Set([
        ...configFiles.eslint,
        ...configFiles.typescript,
        '.gitignore',
        '.prettierignore',
        'libs/eslint/src/**/*.ts',
        'repo.config.ts',
        'package.json',
        'yarn.lock',
      ]),
      ...notTests,
    ])
    expect(knip.files).toEqual([...tools.knip.files, ...gitIgnored])
  })

  it('should take what tsc takes in from each project: its include, or the default, without its exclude', async () => {
    const { typescript } = await loadRepoGlobs(root)
    expect(typescript.files).toEqual([
      '**/*.{ts,tsx,mts,cts}',
      '!**/.*',
      '!**/.*/**',
      '!**/dist/**',
      '!.dist/**',
      '!apps/playground/**',
      'tsup.config.base.mjs',
      'libs/*/tsup.config.mjs',
      'apps/*/tsup.config.mjs',
    ])
    expect(typescript.config).toEqual(
      expect.arrayContaining(['tsconfig.json', 'tsconfig.configs.json', 'libs/tasks/tsconfig.json', 'yarn.lock'])
    )
  })

  it('should give the tests, the package.json of every workspace and of every lib, and the coverage report', async () => {
    const { tests, packageJsons, libPackageJsons, coverageReport, coverageSummary, createdByTasks } =
      await loadRepoGlobs(root)
    expect(tests.files).toEqual(['{libs,apps}/*/{src,examples}/**/*.{test,spec}.ts', '!apps/playground'])
    expect(packageJsons).toEqual(
      expect.arrayContaining([
        'package.json',
        'libs/tasks/package.json',
        'apps/devkit/package.json',
        'scripts/package.json',
      ])
    )
    expect(libPackageJsons).toContain('libs/tasks/package.json')
    expect(libPackageJsons.every((file) => file.startsWith('libs/'))).toBe(true)
    expect([coverageReport, coverageSummary]).toEqual(['.dist/coverage', '.dist/coverage/coverage-summary.json'])
    expect(createdByTasks).toEqual([
      '.dist/coverage/**',
      '.dist/coverage/coverage-summary.json',
      '.yarn/install-state.gz',
    ])
  })

  describe('the config files of repo.config.ts', () => {
    // A file that git ignores is one of a single machine (.claude/settings.local.json), which need not have it
    it('should name files that are there, or that git ignores', async () => {
      const files = Object.values((await loadRepoGlobs(root)).configFiles).flat()
      const ignored = new Set(git(['check-ignore', '--no-index', '--stdin', '-z'], files.join('\0')))
      expect(files.filter((file) => !fs.existsSync(upath.join(root, file)) && !ignored.has(file))).toEqual([])
      expect(files.filter((file) => ignored.has(file))).toEqual(['.claude/settings.local.json'])
    })

    it('should hold every file git holds that is named as a config file (`.config.`)', async () => {
      const listed = new Set(Object.values((await loadRepoGlobs(root)).configFiles).flat())
      const named = filesOfGit().filter((file) => hasExtnamePrefix(file, SemanticExtnamePrefix.config))
      expect(named.length).toBeGreaterThan(30)
      expect(named.filter((file) => !listed.has(file))).toEqual([])
    }, 60_000)

    // Only what git tracks: a scratch file that someone drops in the root is not a config file that was forgotten
    it('should hold every file of the root and its dot folders that git tracks, but those that are no config file', async () => {
      const listed = new Set(Object.values((await loadRepoGlobs(root)).configFiles).flat())
      const ofRoot = git(['ls-files', '-z', '--cached']).filter(
        (file) => !file.includes('/') || file.startsWith('.')
      )
      const isChangeset = (file: string) => /^\.changeset\/(?!README\.md$)[^/]+\.md$/.test(file)
      expect(ofRoot.filter((file) => !listed.has(file) && !NOT_CONFIG[file] && !isChangeset(file))).toEqual([])
      expect(Object.keys(NOT_CONFIG).filter((file) => listed.has(file) || !ofRoot.includes(file))).toEqual([])
    }, 60_000)
  })
})
