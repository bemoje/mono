import { afterAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { listRepoFiles } from '../listRepoFiles'
import os from 'node:os'
import { runProgramSync } from '@bemoje/run/runProgramSync'
import upath from 'upath'

describe(listRepoFiles.name, () => {
  const dirs: string[] = []
  afterAll(() => {
    return dirs.forEach((dir) => {
      return fs.removeSync(dir)
    })
  })
  const dir = () => {
    const root = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'list-repo-files-')))
    dirs.push(root)
    return root
  }
  const git = (root: string, ...args: string[]) => {
    return runProgramSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd: root })
  }

  it('should give what git holds and what it does not ignore, each there on disk, sorted', () => {
    const root = dir()
    git(root, 'init', '-q')
    const files = { '.gitignore': 'dist/\n', 'b.ts': '', 'a/held.ts': '', 'dist/out.js': '', 'gone.ts': '' }
    for (const [file, content] of Object.entries(files)) {
      fs.outputFileSync(upath.join(root, file), content)
    }
    git(root, 'add', '.gitignore', 'a/held.ts', 'gone.ts')
    fs.removeSync(upath.join(root, 'gone.ts'))
    expect(listRepoFiles(root)).toEqual(['.gitignore', 'a/held.ts', 'b.ts'])
    expect(listRepoFiles(root, { isHeld: true })).toEqual(['.gitignore', 'a/held.ts'])
  })

  it('should give nothing outside a git repository', () => {
    expect(listRepoFiles(upath.join(dir(), 'not-there'))).toEqual([])
  })
})
