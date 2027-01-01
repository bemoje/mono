import { CONFIG_FILEPATH } from '../src/constants'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { givenOptions } from './helpers/givenOptions'
import { it } from 'vitest'
import { presets } from '../src/presets'
import { vi } from 'vitest'

const appData = await vi.hoisted(async () => {
  return (await import('./helpers/useTempAppData')).useTempAppData()
})

describe('presets', () => {
  beforeEach(() => {
    return fs.emptyDirSync(appData)
  })
  afterEach(() => {
    return vi.unstubAllEnvs()
  })

  const withConfig = (config: object) => {
    fs.outputJsonSync(CONFIG_FILEPATH, config)
  }

  it('should hold the options of a search, which bfind presets sets', () => {
    expect(presets.settings.command).toBe('bfind presets')
    expect(
      presets.settings.options.map((option) => {
        return option.name
      })
    ).toContain('clip')
    expect(presets.settings.options).toHaveLength(11)
  })

  it.each([
    ['-A', 'Write -a for -A.'],
    ['-I', 'Write --no-interactive for -I.'],
    ['-N', 'Write --no-line-numbers for -N.'],
    ['--action print', 'Write --open, --pipe or --clip <paths|command> for --action.'],
    ['-a=copyPaths', '-a is --absolute now: --open, --pipe and --clip <paths|command> are the actions.'],
    ['-a openInEditor', '-a is --absolute now: write --open code, or your editor for -a openInEditor.'],
    ['-t x -a copyPaths', '-a is --absolute now: write --clip paths for -a copyPaths.'],
    ['+docs', 'Write -p docs for +docs.'],
    ['-R', 'Remove -R: paths are relative to the current working directory'],
  ])('should say, for a preset with %s, what to write in its place', (line, hint) => {
    withConfig({ presets: { old: line } })
    expect(() => {
      return presets.assertValid()
    }).toThrow('The preset old')
    expect(() => {
      return presets.assertValid()
    }).toThrow(hint)
  })

  it('should not save a regex that Git Bash made a path', () => {
    vi.stubEnv('MSYSTEM', 'MINGW64')
    expect(() => {
      return presets.settings.assertSavable?.(givenOptions('-t', 'C:/x'))
    }).toThrow('Git Bash made a regex a path: C:/x.')
  })
})
