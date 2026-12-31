import { PLAYGROUND_SRC } from '../../../src/repo/workspaces/PLAYGROUND_SRC'
import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import fsExtra from 'fs-extra'
import { getCopiedNameProblems } from '../../../src/repo/config/getCopiedNameProblems'
import { getRepoRootDirpath } from '../../../src/repo/workspaces/getRepoRootDirpath'
import { getRepoTags } from '../../../src/repo/config/getRepoTags'
import { it } from 'vitest'
import repo from '../../../../../repo.config.ts'
import upath from 'upath'
import { vi } from 'vitest'

function problemsWithout(line: string) {
  return problemsWhen(repo.root.gitignore, (text) => {
    return text
      .split(/\r?\n/)
      .filter((one) => {
        return one !== line
      })
      .join('\n')
  })
}

/** What is found when one file of this repo reads as `edit` leaves it, and every other one as it is. */
function problemsWhen(file: string, edit: (text: string) => string) {
  const edited = upath.join(getRepoRootDirpath(), file)
  // .gitignore and the JSON files are read by the fs of node, the others by fs-extra
  for (const reader of [fs, fsExtra]) {
    const read = reader.readFileSync
    vi.spyOn(reader, 'readFileSync').mockImplementation(((...args: Parameters<typeof read>) => {
      const content = read(...args)
      if (upath.toUnix(String(args[0])) !== edited) {
        return content
      }
      const text = edit(String(content))
      return typeof content === 'string' ? text : Buffer.from(text)
    }) as typeof read)
  }
  return getCopiedNameProblems(getRepoTags().tags)
}

function problemsWithReplaced(file: string, written: string, instead: string) {
  return problemsWhen(file, (text) => {
    return text.replace(written, instead)
  })
}

function problemOf(file: string, key: string) {
  return expect.objectContaining({ file, key })
}

describe(getCopiedNameProblems.name, () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('should find no file that writes a name of repo.config.ts otherwise, in this repo', () => {
    expect(getCopiedNameProblems(getRepoTags().tags)).toEqual([])
  })

  it('should name .vscode/settings.json when its search does not leave out what a tool writes, as yarn.lock', () => {
    const file = repo.root.vscodeSettings
    const lockfile = repo.root.lockfile
    expect(problemsWithReplaced(file, `"${lockfile}": true`, `"${lockfile}": false`)).toEqual([
      problemOf(file, `search.exclude.${lockfile}`),
    ])
  })

  it('should name .vscode/settings.json when its pattern of directories does not name every kind', () => {
    const file = repo.root.vscodeSettings
    expect(problemsWithReplaced(file, `|${repo.kinds.dev}|`, '|')).toEqual([
      problemOf(file, 'js/ts.preferences.autoImportSpecifierExcludeRegexes'),
    ])
  })

  it('should name package.json when its postinstall sets another directory of git hooks', () => {
    const file = repo.root.packageJson
    const hooks = `core.hooksPath ${repo.root.githooks}`
    expect(problemsWithReplaced(file, hooks, `${hooks}-other`)).toEqual([problemOf(file, 'scripts.postinstall')])
  })

  it('should name package.json when its work script starts another file', () => {
    const file = repo.root.packageJson
    expect(problemsWithReplaced(file, repo.root.workApp, 'other.ts')).toEqual([problemOf(file, 'scripts.work')])
  })

  it('should name .gitignore when it does not ignore .env', () => {
    expect(problemsWithout(repo.root.env)).toEqual([problemOf(repo.root.gitignore, repo.root.env)])
  })

  it.each([
    ['the source of the playground', `${PLAYGROUND_SRC}/`, [PLAYGROUND_SRC]],
    ['.work', `${repo.root.works}/`, [repo.root.works]],
    ['the worktrees', `${repo.root.worktrees}/**`, [repo.root.worktrees]],
    ['the builds, nor where the examples run', repo.root.dist, [repo.root.dist, repo.root.exampleRuns]],
  ])('should name .gitignore when it does not ignore %s', (_name, line, directories) => {
    expect(problemsWithout(line)).toEqual(
      directories.map((directory) => {
        return problemOf(repo.root.gitignore, directory)
      })
    )
  })

  it.each([repo.root.tsconfig, repo.root.tsconfigPaths, repo.root.packageJson])(
    'should name .vscode/settings.json when its schemas do not name %s',
    (named) => {
      const file = repo.root.vscodeSettings
      expect(problemsWithReplaced(file, `"${named}"`, '"other.json"')).toEqual([problemOf(file, 'json.schemas')])
    }
  )

  it('should name .yarnrc.yml when it loads another plugin', () => {
    const file = repo.root.yarnrc
    expect(problemsWithReplaced(file, `./${repo.root.yarnPlugin}`, './other.ts')).toEqual([
      problemOf(file, 'plugins'),
    ])
  })

  it('should name .claude/settings.json when its plans are kept elsewhere than with the works', () => {
    const file = repo.root.claudeSettings
    expect(problemsWithReplaced(file, `${repo.root.works}/plans`, '.claude/plans')).toEqual([
      problemOf(file, 'plansDirectory'),
    ])
  })

  it('should name the hook of .claude/settings.json that starts another file', () => {
    const file = repo.root.claudeSettings
    expect(problemsWithReplaced(file, `${repo.root.workHook} session-start`, 'other.ts session-start')).toEqual([
      expect.objectContaining({
        file,
        key: 'hooks.SessionStart[0].hooks[0].command',
        message: expect.stringContaining(`that it starts ${repo.root.workHook}`),
      }),
    ])
  })

  it('should name each hook of .claude/settings.json when the entry of the hooks is another file', () => {
    const file = repo.root.claudeSettings
    const commands = (text: string) => {
      return text.split(`${repo.root.workHook} `).length - 1
    }
    let written = 0
    const problems = problemsWhen(file, (text) => {
      written = commands(text)
      return text.replaceAll(repo.root.workHook, 'other.ts')
    })
    expect(written).toBeGreaterThan(1)
    expect(problems).toHaveLength(written)
  })

  it.each([`**/${repo.root.playground}/`, repo.tags.temp])(
    'should name tsconfig.json when it does not leave out %s',
    (glob) => {
      const file = repo.root.tsconfig
      expect(problemsWithReplaced(file, `"${glob}"`, '"other"')).toEqual([
        expect.objectContaining({ file, key: 'exclude', message: expect.stringContaining(`that it has ${glob}`) }),
      ])
    }
  )
})
