import { Workspace } from '../Workspace'
import { afterAll } from 'vitest'
import { beforeAll } from 'vitest'
import { createBuildRecord } from '../createBuildRecord'
import { createFixtureRepo } from '../internal/createFixtureRepo'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { runProgramSync } from '@bemoje/run/runProgramSync'
import upath from 'upath'

describe(createBuildRecord.name, () => {
  let fixture: ReturnType<typeof createFixtureRepo>
  let root: string
  let wsDirpath: string
  // Where a build is made and checked, and where it is moved when it passed
  let builtDirpath: string
  let finishedDirpath: string
  const git = (...args: string[]) => {
    return runProgramSync('git', args, { cwd: root })
  }
  const commitAll = () => {
    git('add', '--all')
    git('-c', 'user.name=test', '-c', 'user.email=test@example.com', 'commit', '-q', '-m', 'commit')
  }
  const record = () => {
    return createBuildRecord(
      root,
      new Workspace({ path: wsDirpath, root, packageJson: { name: '@fix/a' } }),
      ['package.json'],
      ['tsconfig.json']
    )
  }
  const build = () => {
    const buildRecord = record()
    const commit = buildRecord.commitOfInputs()
    fs.outputJsonSync(upath.join(finishedDirpath, 'package.json'), {})
    buildRecord.save(commit)
  }

  beforeAll(() => {
    fixture = createFixtureRepo()
    root = fixture.root
    wsDirpath = upath.join(root, 'libs/a')
    builtDirpath = upath.join(wsDirpath, 'dist')
    finishedDirpath = upath.join(root, '.dist/libs/a')
    fs.outputFileSync(upath.join(root, '.gitignore'), 'node_modules\ndist\n.dist\n')
    git('init', '-q')
    commitAll()
  })
  afterAll(() => {
    return fixture.cleanup()
  })

  it('should read the workspace, the workspaces it depends on, however deep, and the shared inputs', () => {
    expect(record().inputs()).toEqual(['libs/a', 'libs/b', 'tsconfig.json'])
  })

  it('should not be current before a build, and be current after a build of committed files', () => {
    fs.removeSync(finishedDirpath)
    expect(record().isCurrent()).toBe(false)
    build()
    expect(record().isCurrent()).toBe(true)
    expect(fs.readFileSync(upath.join(finishedDirpath, '.built-at-commit'), 'utf8')).toMatch(/^[0-9a-f]{40,64}\n$/)
  })

  it("should look at the finished build in .dist, not at a build that is left in the workspace's dist folder", () => {
    build()
    fs.copySync(finishedDirpath, builtDirpath)
    fs.removeSync(finishedDirpath)
    expect(record().isCurrent()).toBe(false)
    fs.removeSync(builtDirpath)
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
    fs.removeSync(finishedDirpath)
    const buildRecord = record()
    const commit = buildRecord.commitOfInputs()
    fs.outputJsonSync(upath.join(finishedDirpath, 'package.json'), {})
    fs.appendFileSync(upath.join(wsDirpath, 'src/one.ts'), '// changed during the build\n')
    buildRecord.save(commit)
    expect(fs.existsSync(upath.join(finishedDirpath, '.built-at-commit'))).toBe(false)
    buildRecord.save(undefined)
    expect(fs.existsSync(upath.join(finishedDirpath, '.built-at-commit'))).toBe(false)
    commitAll()
  })

  it('should not be current when the record holds no commit, or one that git does not know', () => {
    build()
    fs.writeFileSync(upath.join(finishedDirpath, '.built-at-commit'), 'not a commit\n')
    expect(record().isCurrent()).toBe(false)
    fs.writeFileSync(upath.join(finishedDirpath, '.built-at-commit'), `${'0'.repeat(40)}\n`)
    expect(record().isCurrent()).toBe(false)
  })

  it('should throw for a folder that is not a workspace, and give no commit for it', () => {
    const notAWorkspace = createBuildRecord(
      root,
      new Workspace({ path: 'libs/not-a-workspace', root, packageJson: { name: 'not-a-workspace' } }),
      [],
      []
    )
    expect(() => {
      return notAWorkspace.inputs()
    }).toThrow('is not a workspace of')
    expect(notAWorkspace.commitOfInputs()).toBeUndefined()
  })
})
