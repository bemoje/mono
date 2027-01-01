import { afterAll } from 'vitest'
import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { dirpathsOfPATH } from '../../../src/actions/buildIndex/dirpathsOfPATH'
import { expect } from 'vitest'
import { failRealpath } from '../../helpers/failRealpath'
import fs from 'node:fs'
import { it } from 'vitest'
import { makeTempDir } from '../../helpers/makeTempDir'
import path from 'node:path'
import { vi } from 'vitest'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

describe(dirpathsOfPATH.name, () => {
  const root = makeTempDir('dirpathsOfPATH', { 'bin1/tool': '', 'bin2/tool': '', 'file.txt': '' })
  const PATH = (...dirpaths: string[]) => {
    return dirpaths.join(path.delimiter)
  }
  afterEach(() => {
    vi.restoreAllMocks()
  })
  afterAll(() => {
    vi.unstubAllEnvs()
    return removeWhenFree(root)
  })

  it('should give the directories in their order, with forward slashes', () => {
    expect(dirpathsOfPATH(PATH(path.join(root, 'bin2'), path.join(root, 'bin1')))).toEqual([
      `${root}/bin2`,
      `${root}/bin1`,
    ])
  })

  it('should give a directory once, however it is written', () => {
    const written = [`${root}/bin1`, `"${root}/bin1"`, ` ${root}/bin1 `, `${root}/bin1/`, `${root}/bin2/../bin1`]
    expect(dirpathsOfPATH(PATH(...written))).toEqual([`${root}/bin1`])
  })

  it('should leave out what is not there, is a file, is not absolute or is empty', () => {
    expect(dirpathsOfPATH(PATH(`${root}/nosuch`, `${root}/file.txt`, 'bin1', '.', '', ' '))).toEqual([])
    expect(dirpathsOfPATH('')).toEqual([])
  })

  it.each(['ENOENT', 'ENOTDIR', 'ELOOP', 'EACCES', 'EPERM', 'UNKNOWN', 'EIO'])(
    'should leave out a directory that cannot be resolved (%s), and say why',
    (code) => {
      failRealpath(`${root}/bin1`, code)
      const onUnresolvable = vi.fn()
      expect(dirpathsOfPATH(PATH(`${root}/bin1`, `${root}/bin2`), onUnresolvable)).toEqual([`${root}/bin2`])
      expect(onUnresolvable).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ code }))
    }
  )

  it('should let an error through that is none of the file system', () => {
    vi.spyOn(fs.realpathSync, 'native').mockImplementation(() => {
      throw new TypeError('a bug')
    })
    expect(() => {
      return dirpathsOfPATH(PATH(`${root}/bin1`))
    }).toThrow('a bug')
  })

  it('should read the PATH of the environment when it is given none', () => {
    vi.stubEnv('PATH', PATH(`${root}/bin1`))
    expect(dirpathsOfPATH()).toEqual([`${root}/bin1`])
  })
})
