import cp from 'node:child_process'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import os from 'node:os'
import pathe from 'pathe'
import { readChangesets } from './readChangesets'

describe(readChangesets.name, () => {
  it('should read the packages that each changeset names, with its bump and the commit that added it', () => {
    const root = pathe.normalize(fs.realpathSync(fs.mkdtempSync(pathe.join(os.tmpdir(), 'read-changesets-'))))
    const git = (...args: string[]) =>
      cp
        .execFileSync('git', ['-c', 'user.name=test', '-c', 'user.email=test@example.com', ...args], {
          cwd: root,
          encoding: 'utf8',
        })
        .trim()
    try {
      fs.outputFileSync(pathe.join(root, '.changeset/config.json'), '{}')
      fs.outputFileSync(pathe.join(root, '.changeset/README.md'), "---\n'readme': patch\n---\n")
      fs.outputFileSync(
        pathe.join(root, '.changeset/one.md'),
        '---\n\'@fix/a\': minor\n"b": patch\n---\n\nText.\n'
      )
      fs.outputFileSync(pathe.join(root, '.changeset/no-header.md'), 'Just text.\n')
      git('init', '-q')
      git('add', '--all')
      git('commit', '-q', '-m', 'add')
      const first = git('rev-parse', 'HEAD')
      // A file that was added, removed and added again: the commit that added it last counts
      fs.outputFileSync(pathe.join(root, '.changeset/again.md'), '---\nagain: patch\n---\n')
      git('add', '--all')
      git('commit', '-q', '-m', 'add again.md')
      fs.removeSync(pathe.join(root, '.changeset/again.md'))
      git('add', '--all')
      git('commit', '-q', '-m', 'remove again.md')
      fs.outputFileSync(pathe.join(root, '.changeset/again.md'), '---\nagain: patch\n---\n')
      git('add', '--all')
      git('commit', '-q', '-m', 'add again.md again')
      const commit = git('rev-parse', 'HEAD')
      fs.outputFileSync(pathe.join(root, '.changeset/two.md'), '---\nb: major\n---\n\nMore.\n')

      expect(readChangesets(root)).toEqual(
        new Map([
          ['again', [{ file: 'again.md', bump: 'patch', added: commit }]],
          ['@fix/a', [{ file: 'one.md', bump: 'minor', added: first }]],
          [
            'b',
            [
              { file: 'one.md', bump: 'patch', added: first },
              { file: 'two.md', bump: 'major', added: '' },
            ],
          ],
        ])
      )
    } finally {
      fs.removeSync(root)
    }
  })
})
