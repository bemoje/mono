import { afterAll } from 'vitest'
import cp from 'node:child_process'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getRepoFileProblems } from './getRepoFileProblems'
import { getRepoTags } from './getRepoTags'
import { it } from 'vitest'
import os from 'node:os'
import upath from 'upath'

describe(getRepoFileProblems.name, () => {
  const root = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'repo-file-problems-')))
  afterAll(() => fs.removeSync(root))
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
  cp.spawnSync('git', ['init', '-q'], { cwd: root, windowsHide: true })
  cp.spawnSync('git', ['add', 'package.json', 'libs', '.gitignore', 'held.temp.ts', 'LICENSE'], {
    cwd: root,
    windowsHide: true,
  })
  const tags = {
    ts: '**/*.ts',
    temp: '**/*.temp.*',
    json: ['**/*.json', '.gitignore'],
    config: {
      files: ['{package,missing}.json', 'local.json', '<workspace>/nowhere.json', '!x', '**/*.c'],
      any: ['json'],
    },
    code: { any: ['ts'] },
  } as const

  it('should name a held temp file, a held file of no tag, and a file a tag names that is not there', () => {
    expect(getRepoFileProblems(root, { tags }, getRepoTags(root, { tags }).tags)).toEqual([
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
    ])
  })

  it('should check no temp file where the repo has no tag of that name', () => {
    const { temp: _, ...withoutTemp } = tags
    const { tags: ofTags } = getRepoTags(root, { tags: withoutTemp })
    expect(getRepoFileProblems(root, { tags: withoutTemp }, ofTags).map(({ file }) => file)).toEqual([
      'LICENSE',
      'repo.config.ts',
    ])
  })
})
