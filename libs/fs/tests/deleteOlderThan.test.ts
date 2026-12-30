import { beforeEach } from 'vitest'
import { deleteOlderThan } from '../src/deleteOlderThan'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getFileAge } from '../src/getFileAge'
import { it } from 'vitest'
import { vi } from 'vitest'

vi.mock('fs-extra')
vi.mock('../src/getFileAge')

describe(deleteOlderThan.name, () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('removes files older than the threshold', async () => {
    vi.mocked(fs.readdir).mockResolvedValue(['file1.txt', 'file2.txt'] as never)
    vi.mocked(getFileAge).mockResolvedValueOnce(2000).mockResolvedValueOnce(500)
    await deleteOlderThan('/test', 1000)
    expect(fs.remove).toHaveBeenCalledWith('/test/file1.txt')
    expect(fs.remove).not.toHaveBeenCalledWith('/test/file2.txt')
  })

  it('does not remove files if none exceed the age threshold', async () => {
    vi.mocked(fs.readdir).mockResolvedValue(['file1.txt', 'file2.txt'] as never)
    vi.mocked(getFileAge).mockResolvedValue(500)
    await deleteOlderThan('/test', 1000)
    expect(fs.remove).not.toHaveBeenCalled()
  })

  it('leaves what leads nowhere, as a dead link, and goes on', async () => {
    vi.mocked(fs.readdir).mockResolvedValue(['dead', 'loop', 'old.txt'] as never)
    vi.mocked(getFileAge)
      .mockRejectedValueOnce(Object.assign(new Error(), { code: 'ENOENT' }))
      .mockRejectedValueOnce(Object.assign(new Error(), { code: 'ELOOP' }))
      .mockResolvedValueOnce(2000)
    await deleteOlderThan('/test', 1000)
    expect(fs.remove).toHaveBeenCalledExactlyOnceWith('/test/old.txt')
  })

  it('throws any other failure to get the age of a file', async () => {
    vi.mocked(fs.readdir).mockResolvedValue(['file1.txt'] as never)
    vi.mocked(getFileAge).mockRejectedValue(Object.assign(new Error('EIO'), { code: 'EIO' }))
    await expect(deleteOlderThan('/test', 1000)).rejects.toThrow('EIO')
    expect(fs.remove).not.toHaveBeenCalled()
  })

  it('handles an empty directory gracefully', async () => {
    vi.mocked(fs.readdir).mockResolvedValue([] as never)
    await deleteOlderThan('/test', 1000)
    expect(fs.remove).not.toHaveBeenCalled()
  })
})
