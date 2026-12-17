import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { createGitRepo } from '../internal/createGitRepo'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getChangedFilesSinceLastCommit } from '../getChangedFilesSinceLastCommit'
import { getRepoRootDirpath } from '../getRepoRootDirpath'
import { it } from 'vitest'
import upath from 'upath'
import { vi } from 'vitest'

vi.mock('../getRepoRootDirpath', () => {
  return { getRepoRootDirpath: vi.fn() }
})

describe(getChangedFilesSinceLastCommit.name, () => {
  let repo: ReturnType<typeof createGitRepo>

  beforeEach(() => {
    repo = createGitRepo({ '.gitignore': 'ignored.ts\n' })
  })
  afterEach(() => {
    return repo.cleanup()
  })

  it('should list a changed, a staged and a new file, and a deleted file', async () => {
    for (const file of ['changed.ts', 'staged.ts', 'deleted.ts', 'untouched.ts']) {
      repo.write(file)
    }
    repo.commitAll()
    repo.write('changed.ts', 'x')
    repo.write('staged.ts', 'x')
    repo.git('add', 'staged.ts')
    repo.remove('deleted.ts')
    repo.write('new.ts')
    repo.write('ignored.ts')
    expect(await getChangedFilesSinceLastCommit(repo.root)).toEqual([
      'changed.ts',
      'deleted.ts',
      'new.ts',
      'staged.ts',
    ])
  })

  it('should not list the files of the last commit when the working tree is clean', async () => {
    repo.write('a.ts')
    repo.commitAll('first')
    repo.write('b.ts')
    repo.commitAll('last')
    expect(await getChangedFilesSinceLastCommit(repo.root)).toEqual([])
  })

  it('should list a rename as its old and its new path', async () => {
    repo.write('old.ts', 'content')
    repo.commitAll()
    repo.git('mv', 'old.ts', 'new.ts')
    expect(await getChangedFilesSinceLastCommit(repo.root)).toEqual(['new.ts', 'old.ts'])
  })

  it('should give a path with a space or a non-ASCII letter as it is', async () => {
    repo.write('dir with space/ünï cøde.ts')
    repo.commitAll()
    repo.write('dir with space/ünï cøde.ts', 'x')
    repo.write('日本語/新しい ファイル.ts')
    expect(await getChangedFilesSinceLastCommit(repo.root)).toEqual([
      'dir with space/ünï cøde.ts',
      '日本語/新しい ファイル.ts',
    ])
  })

  it('should give paths from the given root, and only those below it', async () => {
    repo.write('pkg/in.ts')
    repo.write('out.ts')
    repo.commitAll()
    repo.write('pkg/in.ts', 'x')
    repo.write('pkg/new.ts')
    repo.write('out.ts', 'x')
    expect(await getChangedFilesSinceLastCommit(upath.join(repo.root, 'pkg'))).toEqual(['in.ts', 'new.ts'])
  })

  it('should default to the repo root', async () => {
    repo.commitAll()
    repo.write('a.ts')
    vi.mocked(getRepoRootDirpath).mockReturnValue(repo.root)
    expect(await getChangedFilesSinceLastCommit()).toEqual(['a.ts'])
  })
})
