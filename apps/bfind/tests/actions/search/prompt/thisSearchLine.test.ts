import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { promptOptions } from '../../../helpers/searchCommand'
import { readSearchLine } from '../../../../src/actions/search/prompt/readSearchLine'
import { testConfig } from '../../../helpers/testConfig'
import { thisSearchLine } from '../../../../src/actions/search/prompt/thisSearchLine'
import { vi } from 'vitest'

await vi.hoisted(async () => {
  return (await import('../../../helpers/useTempAppData')).useTempAppData()
})

describe(thisSearchLine.name, () => {
  const config = testConfig({ presets: { docs: '-f docs --open code -n', md: '-e md' } })

  /** The line of what is typed, with the defaults of the options as a config sets them. */
  const lineOf = (typed: string, defaults: Record<string, string | boolean | string[]> = {}) => {
    const options = promptOptions().map((option) => {
      return option.name in defaults ? { ...option, defaultValue: defaults[option.name] } : option
    })
    return thisSearchLine(readSearchLine(typed, options), config, options)
  }

  it('should read the presets in, and say what is off only where it would else be on', () => {
    expect(lineOf('a -p docs --no-open --no-pipe')).toBe('--filepath a docs --line-numbers')
    expect(lineOf('a --no-open', { open: 'code' })).toBe('--filepath a --no-open')
  })

  describe('with a default of --presets', () => {
    const presets = ['docs']

    it('should leave out what the default names, and say what is off of it', () => {
      expect(lineOf('a --no-open --no-line-numbers --no-pipe', { presets })).toBe(
        '--filepath a --no-line-numbers --no-open'
      )
      expect(lineOf('', { presets })).toBe('')
    })

    it('should write the names typed first, and what is typed after what they hold', () => {
      expect(lineOf('a -p md --no-open', { presets })).toBe('--presets md --filepath a')
      expect(lineOf('-p md -p docs --no-open', { presets })).toBe('--presets md docs --no-open')
    })

    it('should say what is off of a default of the config that no preset changes', () => {
      expect(lineOf('--no-absolute -p md', { presets, absolute: true })).toBe('--presets md --no-absolute')
    })
  })
})
