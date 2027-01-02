import { afterEach } from 'vitest'
import { beforeAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { promptOptionsOf } from '../../../../src/actions/search/promptOptionsOf'
import { searchCommand } from '../../../helpers/searchCommand'
import { readSearchLine } from '../../../../src/actions/search/prompt/readSearchLine'
import { thisSearchLine } from '../../../../src/actions/search/prompt/thisSearchLine'
import { searchPresets } from '../../../helpers/searchPresets'
import { vi } from 'vitest'

await vi.hoisted(async () => {
  return (await import('../../../helpers/useTempAppData')).useTempAppData()
})

describe(thisSearchLine.name, () => {
  const PRESETS = { docs: 'docs --open code -n', md: '-e md', off: '--no-line-numbers -t z' }

  let configured: Record<string, string | boolean | string[]> = {}
  beforeAll(() => {
    searchCommand().use((cmd, pluginBuilder) => {
      pluginBuilder.addValueSource({
        name: 'config',
        replacesDefault: true,
        valueFor: ({ name }) => {
          return configured[name]
        },
      })
      return cmd
    })
  })

  afterEach(() => {
    return vi.unstubAllEnvs()
  })

  /** The line of what is typed, with the defaults of the options as a config sets them. */
  const lineOf = (typed: string, defaults: typeof configured = {}) => {
    configured = defaults
    const cmd = searchCommand()
    const options = promptOptionsOf(cmd)
    const presets = searchPresets().ofLines(PRESETS)
    return thisSearchLine(readSearchLine(typed, { cmd, options }), { cmd, presets, options })
  }

  it('should read the presets in, and say what is off only where it would else be on', () => {
    expect(lineOf('a -p docs --no-open --no-pipe')).toBe('a docs --line-numbers')
    expect(lineOf('a --no-open', { open: 'code' })).toBe('a --no-open')
  })

  it('should keep a glob without an option that has a wildcard as it is given', () => {
    expect(lineOf('*.ts a?p')).toBe('*.ts a?p')
  })

  it('should say that the case counts only where it would else not', () => {
    expect(lineOf('a --no-case-insensitive', { caseInsensitive: true })).toBe('a --no-case-insensitive')
    expect(lineOf('a --no-case-insensitive', { caseInsensitive: false })).toBe('a')
  })

  it.each([
    ['', {}],
    [', also beside a default of --presets', { presets: ['docs'] }],
  ])('should keep what is typed in place of a variable that cannot be used%s', (_with, defaults) => {
    vi.stubEnv('BFIND_SEARCH_MAX_PROMPT_RESULTS', 'abc')
    vi.stubEnv('BFIND_SEARCH_CLIP', 'both')

    // the first is the default of bfind, and still has to be said
    const typed = 'a --max-prompt-results 0 --no-clip'

    expect(lineOf(typed, defaults)).toBe('a --max-prompt-results 0 --no-clip')
  })

  describe('with a default of --presets', () => {
    const presets = ['docs']

    it('should leave out what the default names, and say what is off of it', () => {
      expect(lineOf('a --no-open --no-line-numbers --no-pipe', { presets })).toBe('a --no-line-numbers --no-open')
      expect(lineOf('', { presets })).toBe('')
    })

    it('should keep the names typed, and say after them only what they do not', () => {
      expect(lineOf('a -p md --no-open', { presets })).toBe('a --presets md')
      expect(lineOf('-p md -p docs --no-open -n', { presets })).toBe('--presets md docs --no-open')
    })

    it('should leave out what a preset named after it changes', () => {
      expect(lineOf('-n -p off', { presets })).toBe('--presets off')
      expect(lineOf('--no-open -p docs --open vi -p docs', { presets })).toBe('--presets docs')
      expect(lineOf('-p off -n', { presets })).toBe('--presets off --line-numbers')
    })

    it('should keep a regex before the preset it is typed before, as the first is placed', () => {
      expect(lineOf('-t a -p off -t b', { presets })).toBe('--content-regex a --presets off --content-regex b')
      expect(lineOf('-p md -t a -p off', { presets })).toBe('--presets md --content-regex a --presets off')
    })

    it('should say what is off of a default of the config that no preset changes', () => {
      expect(lineOf('--no-absolute -p md', { presets, absolute: true })).toBe('--presets md --no-absolute')
    })
  })
})
