import { describe } from 'vitest'
import { it } from 'vitest'

describe('paperFiles', () => {
  it.todo('readPaper > should give the text of a paper of a piece of this week, by the path /api/site lists')
  it.todo('readPaper > should refuse .env, ../x, an absolute path and a Windows path with a drive letter alike')
  it.todo('readPaper > should refuse a path with .. inside a piece folder name, a URL-encoded .. and a NUL byte')
  it.todo('readPaper > should refuse .work/work.db, .git/config and a paper of a piece that does not exist')
  it.todo('readPaper > should refuse a design or plan path that is git-ignored and in no piece folder')
  it.todo('readPaper > should refuse a link, or a file behind a linked folder, that leads elsewhere')
  it.todo('readPaper > should refuse what is not a regular file, is larger than 256 KB or is not text')
  it.todo('readPaper > should say in no reason whether a file outside the papers exists')
})
