import { CONFIG_FILEPATH } from '../../../src/constants'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { setPreset } from '../../../src/actions/presets/setPreset'
import { vi } from 'vitest'

const appData = await vi.hoisted(async () => {
  return (await import('../../helpers/useTempAppData')).useTempAppData()
})

const savedPreset = () => {
  return fs.readJsonSync(CONFIG_FILEPATH).presets.mine
}

describe(setPreset.name, () => {
  beforeEach(() => {
    fs.emptyDirSync(appData)
    vi.spyOn(console, 'log').mockImplementation(() => {})
    vi.stubEnv('MSYSTEM', undefined)
  })
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllEnvs()
  })

  it('should save the words as they are given', () => {
    setPreset('mine', ['--text', String.raw`/\bfoo\b/i`, '-b', '!*.{test,spec}.ts', '--no-absolute'])
    expect(savedPreset()).toBe(String.raw`--text /\bfoo\b/i -b !*.{test,spec}.ts --no-absolute`)
    setPreset('mine', ['--text=a b', '-c'])
    expect(savedPreset()).toBe(`'--text=a b' -c`)
  })

  it('should write each option as a word of its own where a preset reads the words otherwise, as -tfoo', () => {
    setPreset('mine', ['-tfoo'])
    expect(savedPreset()).toBe('-t foo')
    setPreset('mine', ['-Ae', 'ts'])
    expect(savedPreset()).toBe('-e ts -A')
  })

  it('should refuse what the command line refuses, as an unknown option or a word without an option, and save nothing', () => {
    for (const words of [['--nosuch'], ['src'], ['-A', 'src'], ['--absolute=true']]) {
      expect(() => {
        return setPreset('mine', words)
      }, words.join(' ')).toThrow()
    }
    expect(fs.existsSync(CONFIG_FILEPATH)).toBe(false)
  })

  it('should fail for a regex that Git Bash made a path', () => {
    vi.stubEnv('MSYSTEM', 'MINGW64')
    expect(() => {
      return setPreset('mine', ['-t', 'C:/Program Files/Git/usememo/i'])
    }).toThrow('Git Bash made a regex a path: C:/Program Files/Git/usememo/i.')
    expect(fs.existsSync(CONFIG_FILEPATH)).toBe(false)
  })
})
