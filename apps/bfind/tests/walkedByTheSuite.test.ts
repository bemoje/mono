import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import upath from 'upath'
import { vi } from 'vitest'
import { assertInTempDir } from './helpers/assertInTempDir'
import { makeTempDir } from './helpers/makeTempDir'
import { indexRecipeOf } from '../src/actions/buildIndex/indexRecipeOf'
import { resolveIncludes } from '../src/actions/buildIndex/resolveIncludes'
import { addIndexOptions } from '../src/actions/buildIndex/addIndexOptions'
import { Command } from '@bemoje/cli/Command'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'
import { getHomeDirectory } from '@bemoje/os/getHomeDirectory'

await vi.hoisted(async () => {
  return (await import('./helpers/useTempAppData')).useTempAppData()
})

// what a test imports that can build an index of what it includes by default
const CAN_BUILD = /src\/cli'|buildIndex\/buildIndex'|addIndexOptions'/

// An include that is typed adds to the home directory: a run of a test that had
// that of whoever runs it would walk it
describe('what a test of bfind can walk', () => {
  it('should be temp directories alone, the home directory too, which a typed include adds to', async () => {
    const more = makeTempDir('walked')
    const argv = ['--include', more, '--no-include-PATH']
    const { settings } = indexRecipeOf({ cmd: addIndexOptions(new Command('index')), argv })
    const filter = {
      dir: () => {
        return true
      },
      file: () => {
        return true
      },
    }

    const walked = resolveIncludes({ settings, log: () => {}, filter, fspaths: [] })

    expect(settings.includePATH).toBe(false)
    expect(settings.include).toEqual([getHomeDirectory(), more])
    walked.forEach(assertInTempDir)
    await removeWhenFree(more)
  })

  it('should have a temp home in every test that can build an index', () => {
    const tests = fs.readdirSync(import.meta.dirname, { recursive: true, encoding: 'utf8' }).filter((name) => {
      return name.endsWith('.test.ts')
    })
    const withoutTempHome = tests.filter((name) => {
      const text = fs.readFileSync(upath.join(import.meta.dirname, name), 'utf8')
      return CAN_BUILD.test(text) && !text.includes('useTempAppData')
    })
    expect(withoutTempHome).toEqual([])
  })
})
