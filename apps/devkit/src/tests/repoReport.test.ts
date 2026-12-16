// What the repo says and what follows from it, against the repo as it is
// @reads **/*

import { BuiltInRepoPrograms } from '@bemoje/monorepo/BuiltInRepoPrograms'
import { createRepoReport } from '../lib/repoReport'
import { describe } from 'vitest'
import { expandGlobs } from '@bemoje/tasks/expandGlobs'
import { expect } from 'vitest'
import { filesTagged } from '@bemoje/tags/filesTagged'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { getReportedPrograms } from '../lib/repoReport'
import { getReportedTags } from '../lib/repoReport'
import { it } from 'vitest'
import { loadRepoGlobs } from '../lib/repoGlobs'
import { loadRepoIndex } from '../lib/repoReport'
import { workspacesOf } from '../lib/repoReport'

describe(createRepoReport.name, { timeout: 60_000 }, () => {
  const root = getRepoRootDirpath()

  it('should give what loadRepoGlobs makes, as it makes it', async () => {
    const globs = await loadRepoGlobs(root)
    const report = await createRepoReport(root)
    expect(report.root).toBe(root)
    expect(report.config).toBe(globs.config)
    expect(report.placeholders).toBe(globs.tags.placeholders)
    expect(report.testReads).toBe(globs.testReads)
    expect(report.problems).toBe(globs.problems)
    expect(report.tags).toEqual(await getReportedTags(root))
    expect(report.untagged).toEqual([])
    expect(report.workspaces).toEqual(workspacesOf(root))
  })

  it('should give the files of each tool, and what decides its result, as a run of the tasks finds them', async () => {
    const globs = await loadRepoGlobs(root)
    const { tools } = await createRepoReport(root)
    expect(Object.keys(tools)).toEqual(['eslint', 'prettier', 'tests'])
    for (const [name, tool] of Object.entries(tools)) {
      expect(tool.globs, name).toBe(globs[name as keyof typeof tools])
      expect(tool.files, name).toEqual(await expandGlobs(tool.globs.files, { root }))
    }
    for (const [name, tool] of [
      ['prettier', tools.prettier],
      ['tests', tools.tests],
    ] as const) {
      expect(tool.config, name).toEqual(await expandGlobs(tool.globs.config, { root }))
    }
    expect(tools.eslint.files).toContain('apps/devkit/src/lib/repoReport.ts')
    expect(tools.tests.files).toContain('apps/devkit/src/tests/repoReport.test.ts')
    expect(tools.tests.files).not.toContain('apps/devkit/src/lib/repoReport.ts')
    expect(tools.prettier.files).not.toContain('yarn.lock')
    expect(tools.eslint).not.toHaveProperty('config')
    expect(tools.prettier.config).toContain('prettier.config.ts')
  })
})

describe(getReportedTags.name, { timeout: 60_000 }, () => {
  const root = getRepoRootDirpath()

  it('should give each tag, those of repo.config.ts first, with what it is, its definition and its files', async () => {
    const tags = await getReportedTags(root)
    const index = await loadRepoIndex(root)
    expect(
      tags.map(({ name }) => {
        return name
      })
    ).toEqual(index.tags.names)
    const byName = Object.fromEntries(
      tags.map((tag) => {
        return [tag.name, tag]
      })
    )
    expect(byName.test).toEqual({
      name: 'test',
      what: 'vitest test suite (`.test.` or `.spec.`)',
      definition: '**/*.{test,spec}.ts',
      isProvided: false,
      readFrom: [],
      files: filesTagged(index, 'test'),
    })
    expect(byName.ts.what).toBeNull()
    // One of devkit by the globs it made, and the files it made them from
    expect(byName.ignored).toMatchObject({ isProvided: true, readFrom: ['.gitignore'] })
    expect(byName.ignored.definition).toContain('**/node_modules/**')
    expect(byName.lib.definition).toMatch(/^\{libs\/array,.*,libs\/types\}\/\*\*$/)
    expect(byName.lib.readFrom).toEqual(['package.json'])
    expect(byName.private.readFrom).toEqual(['package.json', 'the package.json of each workspace'])
    expect(byName.root.definition).toBe('not: workspace')
  })

  it('should make the index once for a root', async () => {
    expect(await loadRepoIndex(root)).toBe(await loadRepoIndex(root))
  })
})

describe(getReportedPrograms.name, () => {
  it('should give every program devkit starts, the built-in way where repo.config.ts declares none', () => {
    const programs = getReportedPrograms({ editor: { run: 'program', command: 'idea' } })
    expect(
      programs.map(({ name }) => {
        return name
      })
    ).toEqual(Object.keys(BuiltInRepoPrograms))
    expect(
      programs.find(({ name }) => {
        return name === 'editor'
      })
    ).toEqual({
      name: 'editor',
      program: { run: 'program', command: 'idea' },
      isDeclared: true,
    })
    expect(
      programs.find(({ name }) => {
        return name === 'attw'
      })
    ).toEqual({
      name: 'attw',
      program: BuiltInRepoPrograms.attw,
      isDeclared: false,
    })
  })

  it('should give the built-in way of each without programs', () => {
    expect(
      getReportedPrograms().every(({ isDeclared }) => {
        return !isDeclared
      })
    ).toBe(true)
  })

  it('should be in the report, from the programs of repo.config.ts', { timeout: 60_000 }, async () => {
    const root = getRepoRootDirpath()
    const { config, programs } = await createRepoReport(root)
    expect(programs).toEqual(getReportedPrograms(config.programs))
  })
})

describe(workspacesOf.name, () => {
  it('should give each workspace by its path from the root, with its name and its kind', () => {
    const workspaces = workspacesOf(getRepoRootDirpath())
    expect(workspaces).toContainEqual({ path: 'libs/tasks', name: '@bemoje/tasks', kind: 'lib' })
    expect(workspaces).toContainEqual({ path: 'apps/devkit', name: '@bemoje/devkit', kind: 'app' })
    expect(
      workspaces.map(({ path }) => {
        return path
      })
    ).toEqual(
      workspaces
        .map(({ path }) => {
          return path
        })
        .toSorted()
    )
  })
})
