import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { createGitRepo } from '../internal/createGitRepo'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getChangedFilesSinceLastPush } from '../getChangedFilesSinceLastPush'
import { getRepoRootDirpath } from '../getRepoRootDirpath'
import { it } from 'vitest'
import { vi } from 'vitest'

vi.mock('../getRepoRootDirpath', () => {
  return { getRepoRootDirpath: vi.fn() }
})

describe(getChangedFilesSinceLastPush.name, () => {
  let repo: ReturnType<typeof createGitRepo>

  beforeEach(() => {
    repo = createGitRepo()
  })
  afterEach(() => {
    return repo.cleanup()
  })

  it('should give undefined when the branch has no upstream', async () => {
    repo.write('a.ts')
    repo.commitAll()
    expect(await getChangedFilesSinceLastPush(repo.root)).toBeUndefined()
  })

  it('should list the files of the unpushed commits and of the working tree, not those of the pushed', async () => {
    repo.write('pushed.ts')
    repo.write('edited.ts')
    repo.commitAll('pushed')
    repo.addUpstream()
    expect(await getChangedFilesSinceLastPush(repo.root)).toEqual([])
    repo.write('unpushed.ts')
    repo.commitAll('unpushed')
    repo.write('edited.ts', 'x')
    repo.write('new.ts')
    expect(await getChangedFilesSinceLastPush(repo.root)).toEqual(['edited.ts', 'new.ts', 'unpushed.ts'])
  })

  it('should list a deleted file and a rename as its old and its new path', async () => {
    repo.write('gone.ts')
    repo.write('old.ts', 'content')
    repo.commitAll()
    repo.addUpstream()
    repo.remove('gone.ts')
    repo.git('mv', 'old.ts', 'new.ts')
    repo.commitAll()
    expect(await getChangedFilesSinceLastPush(repo.root)).toEqual(['gone.ts', 'new.ts', 'old.ts'])
  })

  it('should give a path with a space or a non-ASCII letter as it is', async () => {
    repo.write('a.ts')
    repo.commitAll()
    repo.addUpstream()
    repo.write('dir with space/ünï cøde.ts')
    repo.commitAll()
    repo.write('日本語/新しい ファイル.ts')
    expect(await getChangedFilesSinceLastPush(repo.root)).toEqual([
      'dir with space/ünï cøde.ts',
      '日本語/新しい ファイル.ts',
    ])
  })

  it('should default to the repo root', async () => {
    repo.write('a.ts')
    repo.commitAll()
    repo.addUpstream()
    repo.write('b.ts')
    vi.mocked(getRepoRootDirpath).mockReturnValue(repo.root)
    expect(await getChangedFilesSinceLastPush()).toEqual(['b.ts'])
  })
})
