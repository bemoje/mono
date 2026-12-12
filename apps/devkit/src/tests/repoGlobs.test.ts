// repo.config.ts against the repo as it is
// @reads **/*

import { afterAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { it } from 'vitest'
import { loadRepoGlobs } from '../lib/repoGlobs'
import os from 'node:os'
import { readIgnoreFileGlobs } from '@bemoje/monorepo/readIgnoreFileGlobs'
import { repoGlobsOf } from '../lib/repoGlobs'
import { runProgramSync } from '@bemoje/run/runProgramSync'
import upath from 'upath'

/** The globs of the tasks of this repo, made from its repo.config.ts and the files it names. */
describe(loadRepoGlobs.name, { timeout: 60_000 }, () => {
  const root = getRepoRootDirpath()
  const not = (globs: string[]) => {
    return globs.map((glob) => {
      return `!${glob}`
    })
  }
  const gitignore = readIgnoreFileGlobs(root, '.gitignore').globs

  it('should not give the globs of a root before they are made, and then the same each time', async () => {
    expect(() => {
      return repoGlobsOf('C:/nowhere')
    }).toThrow('are made when a run starts (loadRepoGlobs), and were not')
    const globs = await loadRepoGlobs(root)
    expect(await loadRepoGlobs(root)).toBe(globs)
    expect(repoGlobsOf(root)).toBe(globs)
  })

  it('should give each tool the globs of its query, and as what decides its result its config, what the tags it reaches are read from, and what every tool depends on', async () => {
    const { eslint, knip, gitIgnored, notTests, problems, globsOf } = await loadRepoGlobs(root)
    expect(problems).toEqual([])
    expect(gitIgnored).toEqual(not(gitignore))
    expect(notTests).toEqual(['!**/*.{test,spec}.ts'])
    expect(eslint.files).toEqual(['**/*.{ts,tsx,mts,cts}', '**/*.{js,mjs,cjs,jsx}', '**/*.vue', ...not(gitignore)])
    expect(eslint.config).toEqual([
      ...globsOf({ or: ['eslint', 'typescript'] }),
      '.gitignore',
      'repo.config.ts',
      'package.json',
      'yarn.lock',
      ...notTests,
    ])
    expect(knip.files).toEqual([...globsOf('code'), ...globsOf('package'), ...not(gitignore)])
  })

  it('should take what the checker takes in from each project: its include, or the default (the .vue files too for vue-tsc), without its exclude', async () => {
    const { typescript } = await loadRepoGlobs(root)
    expect(typescript.files).toEqual([
      '**/*.{ts,tsx,mts,cts,vue}',
      '!**/.*',
      '!**/.*/**',
      '!**/dist/',
      '!**/.dist/',
      '!**/apps/playground/',
    ])
    expect(typescript.config).toEqual(expect.arrayContaining(['tsconfig.json', 'repo.config.ts', 'yarn.lock']))
  })

  it('should give the tests, the coverage, the package.json of every workspace and of every lib, and the report', async () => {
    const globs = await loadRepoGlobs(root)
    const { tests, coverage, packageJsons, libPackageJsons, sourceFiles, libSourceFiles } = globs
    expect(tests.files).toEqual(['**/*.{test,spec}.ts', '!apps/playground/**', ...not(gitignore)])
    expect(tests.config).toContain('.gitignore')
    expect(coverage[1]).toBe('!**/*.temp.*')
    expect(packageJsons[0]).toBe('package.json')
    expect(packageJsons[1]).toMatch(/^\{(apps\/[\w-]+,)*apps\/devkit,.*,libs\/types\}\/package\.json$/)
    expect(libPackageJsons).toEqual([globs.tags.tags.definitions.libPackage].flat().map(String))
    expect(libPackageJsons[0]).toMatch(/^\{libs\/array,.*\}\/package\.json$/)
    expect(sourceFiles[0]).toMatch(/\/src\/\*\*\/\*\.\{ts,tsx,mts,cts\}$/)
    expect(libSourceFiles[0]).toMatch(/^\{libs\/array,/)
    // What the task index-ts writes and removes, and what it reads: the files directly in src/ and src/types/
    expect(globs.libIndexFiles[0]).toBe('libs/array/src/{index.ts,tests/index.test.ts,index.test.ts}')
    expect(globs.libExportFiles[0]).toBe('libs/array/src/{*,types/*}.ts')
    expect([globs.coverageReport, globs.coverageSummary]).toEqual([
      '.dist/coverage',
      '.dist/coverage/coverage-summary.json',
    ])
    expect(globs.createdByTasks).toEqual([
      '.dist/coverage/**',
      '.dist/coverage/coverage-summary.json',
      '.yarn/install-state.gz',
    ])
  })

  describe('a query that has no globs, or names a tag the repo does not declare', () => {
    const fixture = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'repo-globs-')))
    afterAll(() => {
      return fs.removeSync(fixture)
    })
    const files: Record<string, string> = {
      'package.json': JSON.stringify({ name: 'fixture', workspaces: ['libs/*'] }),
      'libs/a/package.json': JSON.stringify({ name: '@fix/a' }),
      'libs/a/src/one.ts': 'export const one = 1\n',
      'libs/a/src/one.test.ts': '',
      'other.ts': '',
      'vitest.config.ts': 'export default { test: { coverage: { reportsDirectory: `.dist/coverage` } } }\n',
      'repo.config.ts': `export default ${JSON.stringify({
        tags: { ts: '**/*.ts', test: '**/*.test.ts' },
        tools: {
          eslint: { files: ['ts', 'lib'], configuredBy: [] },
          prettier: { files: [], configuredBy: [] },
          knip: { files: [], configuredBy: [] },
          typescript: { projects: [], configuredBy: [] },
          vitest: { tests: ['test'], coverage: [], configuredBy: [] },
        },
      })}\n`,
    }
    for (const [file, content] of Object.entries(files)) {
      fs.outputFileSync(upath.join(fixture, file), content)
    }
    runProgramSync('git', ['init', '-q'], { cwd: fixture })

    it('should give the files of the query when the run starts, with one problem that says to declare a tag', async () => {
      const { eslint, sourceFiles, problems } = await loadRepoGlobs(fixture)
      expect(eslint.files).toEqual(['libs/a/src/one.test.ts', 'libs/a/src/one.ts'])
      expect(sourceFiles).toEqual([])
      expect(
        problems.map(({ key }) => {
          return key
        })
      ).toEqual([
        'tags.config',
        'tags: ts lib',
        'tags.package',
        'tags.libPackage',
        'tags.sourceTs',
        'tags.libSourceTs',
      ])
      expect(problems[1].message).toBe(
        'repo.config.ts: devkit asks the files of ts lib as globs, and there are none ("ts" and "lib" both have to match, which globs do not say.). It takes the files as they are when the run starts. Declare a tag that says them with globs.'
      )
      expect(problems[0].message).toBe(
        'repo.config.ts: devkit asks the files of the tag config, which it does not declare: they are none.'
      )
    })
  })
})
