import { afterAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getRepoFileProblems } from '../getRepoFileProblems'
import { getRepoTags } from '../getRepoTags'
import { it } from 'vitest'
import os from 'node:os'
import { runProgramSync } from '@bemoje/run/runProgramSync'
import upath from 'upath'

describe(getRepoFileProblems.name, () => {
  const root = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'repo-file-problems-')))
  afterAll(() => {
    return fs.removeSync(root)
  })
  const files: Record<string, string> = {
    'package.json': JSON.stringify({ name: 'fixture', workspaces: ['libs/*'] }),
    'libs/a/package.json': JSON.stringify({ name: '@fix/a' }),
    'libs/a/src/one.ts': '',
    '.gitignore': 'local.json\n',
    'held.temp.ts': '',
    'LICENSE': '',
    'untracked.txt': '',
  }
  for (const [file, content] of Object.entries(files)) {
    fs.outputFileSync(upath.join(root, file), content)
  }
  runProgramSync('git', ['init', '-q'], { cwd: root })
  // Not the ignore file of the machine, which may name a file of the fixture
  runProgramSync('git', ['config', 'core.excludesFile', ''], { cwd: root })
  runProgramSync('git', ['add', 'package.json', 'libs', '.gitignore', 'held.temp.ts', 'LICENSE'], { cwd: root })
  const tags = {
    ts: '**/*.ts',
    temp: '**/*.temp.*',
    json: ['**/*.json', '.gitignore'],
    config: {
      files: ['{package,missing}.json', 'local.json', '<workspace>/nowhere.json', '!x', '**/*.c'],
      any: ['json'],
    },
    code: { any: ['ts'] },
    // Globs of a place: the first two take a file (one git does not hold yet), the other two none
    place: ['libs/a/src/*.ts', 'untracked.*', 'libs/gone/**', '!libs/a/none/*'],
  } as const
  const noFile = (tag: string, glob: string) => {
    return {
      file: 'repo.config.ts',
      key: `tags.${tag}`,
      message: `repo.config.ts: tags.${tag}: ${glob} is a glob of a place, and takes no file there that git holds or does not ignore.`,
    }
  }

  it('should name a held temp file, a held file of no tag, and what a tag names that is not there', () => {
    expect(getRepoFileProblems(root, { tags }, getRepoTags(root, { tags }))).toEqual([
      {
        file: 'held.temp.ts',
        key: 'temp',
        message:
          'held.temp.ts: git holds it, and it is tagged temp, which git is never to hold: git rm --cached it, or rename it.',
      },
      {
        file: 'LICENSE',
        key: 'tags',
        message:
          'LICENSE: git holds it, and no tag of repo.config.ts takes it: add it to a tag that says what it is.',
      },
      {
        file: 'repo.config.ts',
        key: 'tags.config',
        message:
          'repo.config.ts: tags.config names missing.json, which is not there, and .gitignore does not leave it out.',
      },
      noFile('config', '<workspace>/nowhere.json'),
      noFile('place', 'libs/gone/**'),
      noFile('place', '!libs/a/none/*'),
    ])
  })

  it('should not check a glob of a name (`**/`), which is of no place, or of a placeholder with no folder', () => {
    const ofName = { ts: '**/*.ts', json: ['**/*.json', '.gitignore'], none: ['**/*.none', '<app>/src/**'] }
    const problems = getRepoFileProblems(root, { tags: ofName }, getRepoTags(root, { tags: ofName }))
    expect(
      problems.filter(({ key }) => {
        return key === 'tags.none'
      })
    ).toEqual([])
  })

  it('should check no temp file where the repo has no tag of that name', () => {
    const { temp: _, ...withoutTemp } = tags
    const ofTags = getRepoTags(root, { tags: withoutTemp })
    expect(
      getRepoFileProblems(root, { tags: withoutTemp }, ofTags).map(({ file }) => {
        return file
      })
    ).toEqual([
      'LICENSE',
      ...Array.from({ length: 4 }, () => {
        return 'repo.config.ts'
      }),
    ])
  })
})
