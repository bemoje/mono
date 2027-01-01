import { CONFIG_FILEPATH } from '../../../src/constants'
import { INDEX_DATA_DIRPATH } from '../../../src/constants'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { printConfigPaths } from '../../../src/actions/config/printConfigPaths'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'
import { stripVTControlCharacters } from 'node:util'
import upath from 'upath'
import { vi } from 'vitest'
import { emptyWhenFree } from '../../helpers/emptyWhenFree'

const appData = await vi.hoisted(async () => {
  return (await import('../../helpers/useTempAppData')).useTempAppData()
})

describe(printConfigPaths.name, () => {
  let printed: string[] = []
  beforeEach(async () => {
    await emptyWhenFree(appData)
    printed = []
    vi.spyOn(console, 'log').mockImplementation((line: string) => {
      return void printed.push(stripVTControlCharacters(line))
    })
  })
  afterEach(() => {
    return vi.restoreAllMocks()
  })

  /** The line printed for a name, in its three columns. */
  const lineOf = (name: string) => {
    const line = printed.find((candidate) => {
      return candidate.startsWith(`  ${name}`)
    })
    return line?.trim().split(/\s{2,}/)
  }

  it('should print the directory, then what bfind makes there, each said to be not there before it is', async () => {
    await removeWhenFree(appData)
    printConfigPaths()
    expect(printed[0]).toBe(appData)
    expect(
      printed.slice(1).map((line) => {
        return line.trim().split(/\s{2,}/)[0]
      })
    ).toEqual(['config-history', 'config.json', 'index', 'index.lock', 'index.log'])
    expect(
      printed.slice(1).every((line) => {
        return line.endsWith('not there')
      })
    ).toBe(true)
  })

  it('should print what each is, its size and when it changed', () => {
    fs.writeFileSync(CONFIG_FILEPATH, 'x'.repeat(2048))
    const changed = new Date(2026, 0, 31, 9, 5)
    fs.utimesSync(CONFIG_FILEPATH, changed, changed)
    printConfigPaths()
    expect(lineOf('config.json')).toEqual([
      'config.json',
      'the config: bfind config edit',
      '2.0 kB, 2026-01-31 09:05',
    ])
  })

  it('should print a directory with a slash, how many files are in it and below, and their size together', () => {
    fs.outputFileSync(upath.join(INDEX_DATA_DIRPATH, '1', 'files.txt'), 'x'.repeat(1000))
    fs.outputFileSync(upath.join(INDEX_DATA_DIRPATH, '2', 'files.txt'), 'x'.repeat(23))
    printConfigPaths()
    expect(lineOf('index/')?.slice(0, 2)).toEqual([
      'index/',
      'the index, a directory for each build: the newest 2 are kept',
    ])
    expect(lineOf('index/')?.[2]).toMatch(/^2 files, 1023 B, /)
  })

  it('should print what else is in the directory, without saying what it is', () => {
    fs.writeFileSync(upath.join(appData, 'search-history.txt'), '')
    printConfigPaths()
    expect(lineOf('search-history.txt')?.[1]).toMatch(/^0 B, /)
  })
})
