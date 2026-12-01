import { afterAll } from 'vitest'
import { beforeAll } from 'vitest'
import cp from 'node:child_process'
import { createBuildRecord } from './createBuildRecord'
import { createFixtureRepo } from '../internal/createFixtureRepo'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import upath from 'upath'

describe(createBuildRecord.name, () => {
  let fixture: ReturnType<typeof createFixtureRepo>
  let root: string
  let wsDirpath: string
  const git = (...args: string[]) => cp.execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim()
  const commitAll = () => {
    git('add', '--all')
    git('-c', 'user.name=test', '-c', 'user.email=test@example.com', 'commit', '-q', '-m', 'commit')
  }
  const record = () => createBuildRecord(root, wsDirpath, ['package.json'], ['tsconfig.json'])
  const build = () => {
    const buildRecord = record()
    const commit = buildRecord.commitOfInputs()
    fs.outputJsonSync(upath.join(wsDirpath, 'dist/package.json'), {})
    buildRecord.save(commit)
  }

  beforeAll(() => {
    fixture = createFixtureRepo()
    root = fixture.root
    wsDirpath = upath.join(root, 'libs/a')
    fs.outputFileSync(upath.join(root, '.gitignore'), 'node_modules\ndist\n')
    git('init', '-q')
    commitAll()
  })
  afterAll(() => fixture.cleanup())

  it('should read the workspace, the workspaces it depends on, however deep, and the shared inputs', () => {
    expect(record().inputs()).toEqual(['libs/a', 'libs/b', 'tsconfig.json'])
  })

  it('should not be current before a build, and be current after a build of committed files', () => {
    fs.removeSync(upath.join(wsDirpath, 'dist'))
    expect(record().isCurrent()).toBe(false)
    build()
    expect(record().isCurrent()).toBe(true)
  })

  it('should not be current when a file of a workspace it depends on changed since', () => {
    build()
    fs.appendFileSync(upath.join(root, 'libs/b/src/bee.ts'), '// changed\n')
    expect(record().isCurrent()).toBe(false)
    expect(record().commitOfInputs()).toBeUndefined()
    commitAll()
    expect(record().isCurrent()).toBe(false)
  })

  it('should not be current when a new file is there that git does not track yet', () => {
    build()
    expect(record().isCurrent()).toBe(true)
    fs.outputFileSync(upath.join(wsDirpath, 'src/new.ts'), 'export const n = 1\n')
    expect(record().isCurrent()).toBe(false)
    commitAll()
  })

  it('should leave no commit when the files changed while the build ran, or were not committed', () => {
    fs.removeSync(upath.join(wsDirpath, 'dist'))
    const buildRecord = record()
    const commit = buildRecord.commitOfInputs()
    fs.outputJsonSync(upath.join(wsDirpath, 'dist/package.json'), {})
    fs.appendFileSync(upath.join(wsDirpath, 'src/one.ts'), '// changed during the build\n')
    buildRecord.save(commit)
    expect(fs.existsSync(upath.join(wsDirpath, 'dist/.built-at-commit'))).toBe(false)
    buildRecord.save(undefined)
    expect(fs.existsSync(upath.join(wsDirpath, 'dist/.built-at-commit'))).toBe(false)
    commitAll()
  })

  it('should not be current when the record holds no commit, or one that git does not know', () => {
    build()
    fs.writeFileSync(upath.join(wsDirpath, 'dist/.built-at-commit'), 'not a commit\n')
    expect(record().isCurrent()).toBe(false)
    fs.writeFileSync(upath.join(wsDirpath, 'dist/.built-at-commit'), `${'0'.repeat(40)}\n`)
    expect(record().isCurrent()).toBe(false)
  })

  it('should throw for a folder that is not a workspace, and give no commit for it', () => {
    const notAWorkspace = createBuildRecord(root, upath.join(root, 'libs/not-a-workspace'), [], [])
    expect(() => notAWorkspace.inputs()).toThrow('is not a workspace of')
    expect(notAWorkspace.commitOfInputs()).toBeUndefined()
  })
})
