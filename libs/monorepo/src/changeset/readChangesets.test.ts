import cp from 'node:child_process'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import os from 'node:os'
import { readChangesets } from './readChangesets'
import upath from 'upath'

describe(readChangesets.name, () => {
  it('should read the packages that each changeset names, with its bump and the commit that added it', () => {
    const root = upath.normalize(fs.realpathSync(fs.mkdtempSync(upath.join(os.tmpdir(), 'read-changesets-'))))
    const git = (...args: string[]) =>
      cp
        .execFileSync('git', ['-c', 'user.name=test', '-c', 'user.email=test@example.com', ...args], {
          cwd: root,
          encoding: 'utf8',
        })
        .trim()
    try {
      fs.outputFileSync(upath.join(root, '.changeset/config.json'), '{}')
      fs.outputFileSync(upath.join(root, '.changeset/README.md'), "---\n'readme': patch\n---\n")
      fs.outputFileSync(
        upath.join(root, '.changeset/one.md'),
        '---\n\'@fix/a\': minor\n"b": patch\n---\n\nText.\n'
      )
      fs.outputFileSync(upath.join(root, '.changeset/no-header.md'), 'Just text.\n')
      git('init', '-q')
      git('add', '--all')
      git('commit', '-q', '-m', 'add')
      const commit = git('rev-parse', 'HEAD')
      fs.outputFileSync(upath.join(root, '.changeset/two.md'), '---\nb: major\n---\n\nMore.\n')

      expect(readChangesets(root)).toEqual(
        new Map([
          ['@fix/a', [{ file: 'one.md', bump: 'minor', added: commit }]],
          [
            'b',
            [
              { file: 'one.md', bump: 'patch', added: commit },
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
