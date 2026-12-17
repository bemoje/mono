// repo.config.ts against the repo as it is
// @reads **/*

import { describe } from 'vitest'
import { expect } from 'vitest'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { it } from 'vitest'
import { loadRepoGlobs } from '../lib/repoGlobs'
import { readIgnoreFileGlobs } from '@bemoje/monorepo/readIgnoreFileGlobs'
import { repoGlobsOf } from '../lib/repoGlobs'

/** The globs of the commands of this repo, made from its repo.config.ts and the files it names. */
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
    const { eslint, prettier, gitIgnored, problems, globsOf } = await loadRepoGlobs(root)
    expect(problems).toEqual([])
    expect(gitIgnored).toEqual(not(gitignore))
    expect(eslint.files).toEqual(['**/*.{ts,tsx,mts,cts}', '**/*.{js,mjs,cjs,jsx}', '**/*.vue', ...not(gitignore)])
    expect(eslint).toEqual({ files: eslint.files })
    expect(prettier.config).toEqual([
      ...globsOf({ or: ['prettier', 'editorconfig'] }),
      '.gitignore',
      'repo.config.ts',
      'package.json',
      'yarn.lock',
      '!**/*.{test,spec}.ts',
    ])
  })

  it('should give the tests, and what decides the result of every test', async () => {
    const { tests } = await loadRepoGlobs(root)
    expect(tests.files).toEqual(['**/*.{test,spec}.ts', '!apps/playground/**', ...not(gitignore)])
    expect(tests.config).toEqual(
      expect.arrayContaining(['vitest.config.ts', 'tsconfig.json', 'repo.config.ts', 'package.json', 'yarn.lock'])
    )
    expect(tests.config).toContain('.gitignore')
  })

  // Last: it adds a problem to the globs of this repo
  it('should give the files of a query that has no globs as they are when the run starts, with one problem that says to declare a tag', async () => {
    const { globsOf, problems } = await loadRepoGlobs(root)
    const files = globsOf('ts', 'lib')
    expect(files).toContain('libs/array/src/index.ts')
    expect(files).not.toContain('apps/devkit/src/main.ts')
    globsOf('ts', 'lib')
    expect(problems).toEqual([
      {
        file: 'repo.config.ts',
        key: 'tags: ts lib',
        message:
          'repo.config.ts: devkit asks the files of ts lib as globs, and there are none ("ts" and "lib" both have to match, which globs do not say.). It takes the files as they are when the run starts. Declare a tag that says them with globs.',
      },
    ])
  })
})
