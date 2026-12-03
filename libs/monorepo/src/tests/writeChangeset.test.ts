import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import os from 'node:os'
import upath from 'upath'
import { writeChangeset } from '../writeChangeset'

describe(writeChangeset.name, () => {
  it('should write a changeset that bumps every named package by the same step', () => {
    const root = fs.mkdtempSync(upath.join(os.tmpdir(), 'write-changeset-'))
    try {
      const file = writeChangeset(
        root,
        'rebundle',
        ['app', '@fix/a'],
        'patch',
        'Rebuilt.',
        new Date('2026-12-01T05:06:07Z')
      )
      expect(file).toBe('.changeset/rebundle-20261201050607.md')
      expect(fs.readFileSync(upath.join(root, file), 'utf8')).toBe(
        "---\n'app': patch\n'@fix/a': patch\n---\n\nRebuilt.\n"
      )
      expect(writeChangeset(root, 'add', ['x'], 'minor', 'New.')).toMatch(/^\.changeset\/add-\d{14}\.md$/)
    } finally {
      fs.removeSync(root)
    }
  })
})
