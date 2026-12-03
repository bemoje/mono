// What the repo says and what follows from it, against the repo as it is
// @reads **/*

import { createRepoReport } from './repoReport'
import { describe } from 'vitest'
import { expandGlobs } from '@bemoje/tasks/expandGlobs'
import { expect } from 'vitest'
import { getConfigFileNamesByKey } from '@bemoje/monorepo/getConfigFileNamesByKey'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { it } from 'vitest'
import { loadRepoGlobs } from './repoGlobs'
import { workspacesOf } from './repoReport'

describe(createRepoReport.name, () => {
  const root = getRepoRootDirpath()

  it('should give what loadRepoGlobs makes, as it makes it', async () => {
    const globs = await loadRepoGlobs(root)
    const report = await createRepoReport(root)
    expect(report.root).toBe(root)
    expect(report.config).toBe(globs.config)
    expect(report.configFiles).toBe(globs.configFiles)
    expect(report.ignored).toBe(globs.ignored)
    expect(report.testReads).toBe(globs.testReads)
    expect(report.problems).toBe(globs.problems)
    expect(report.configFileNames).toEqual(getConfigFileNamesByKey(globs.config))
    expect(report.workspaces).toEqual(workspacesOf(root))
  })

  it('should give the files of each tool, and what decides its result, as a run of the tasks finds them', async () => {
    const globs = await loadRepoGlobs(root)
    const { tools } = await createRepoReport(root)
    expect(Object.keys(tools)).toEqual(['eslint', 'prettier', 'knip', 'typescript', 'tests'])
    for (const [name, tool] of Object.entries(tools)) {
      expect(tool.globs, name).toBe(globs[name as keyof typeof tools])
      expect(tool.files, name).toEqual(await expandGlobs(tool.globs.files, { root }))
      expect(tool.config, name).toEqual(await expandGlobs(tool.globs.config, { root }))
    }
    expect(tools.eslint.files).toContain('apps/devkit/src/lib/repoReport.ts')
    expect(tools.tests.files).toContain('apps/devkit/src/lib/repoReport.test.ts')
    expect(tools.tests.files).not.toContain('apps/devkit/src/lib/repoReport.ts')
    expect(tools.prettier.files).not.toContain('yarn.lock')
    expect(tools.typescript.config).toContain('repo.config.ts')
  }, 60_000)
})

describe(workspacesOf.name, () => {
  it('should give each workspace by its path from the root, with its name and its kind', () => {
    const workspaces = workspacesOf(getRepoRootDirpath())
    expect(workspaces).toContainEqual({ path: 'libs/tasks', name: '@bemoje/tasks', kind: 'lib' })
    expect(workspaces).toContainEqual({ path: 'apps/devkit', name: '@bemoje/devkit', kind: 'app' })
    expect(workspaces).toContainEqual({ path: 'scripts', name: 'scripts', kind: null })
    expect(workspaces.map(({ path }) => path)).toEqual(workspaces.map(({ path }) => path).toSorted())
  })
})
