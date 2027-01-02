import { describe } from 'vitest'
import { expect } from 'vitest'
import { givenOptions } from '../../helpers/givenOptions'
import { isWindows } from '@bemoje/os/isWindows'
import { it } from 'vitest'
import { promptOptionsOf } from '../../../src/actions/search/promptOptionsOf'
import { searchCommand } from '../../helpers/searchCommand'
import { readSearchLine } from '../../../src/actions/search/prompt/readSearchLine'
import { searchOptionsOf } from '../../../src/actions/search/searchOptionsOf'
import { searchPresets } from '../../helpers/searchPresets'
import { vi } from 'vitest'

await vi.hoisted(async () => {
  return (await import('../../helpers/useTempAppData')).useTempAppData()
})

describe(searchOptionsOf.name, () => {
  const cmd = searchCommand()
  const fromLines = (lines: Record<string, string>) => {
    return { cmd, presets: searchPresets().ofLines(lines) }
  }
  const from = fromLines({ ts: '-e ts tsx -n', docs: '-p ts -f docs' })
  const promptOptions = () => {
    return promptOptionsOf(cmd)
  }
  const expected = {
    filepath: ['foo', 'docs'],
    presets: ['docs'],
    ext: ['.ts', '.tsx'],
    lineNumbers: false,
    basename: [],
    text: [],
    caseInsensitive: !!isWindows(),
    contentSearchMaxSizeMb: 1,
    maxPromptResults: 0,
  }

  it('should read each preset where it is named, and let --no- turn a flag off', () => {
    const given = readSearchLine('foo -p docs --no-line-numbers', promptOptions())
    expect(searchOptionsOf(given, from)).toEqual(expected)
  })

  it('should say the same for the words of the command line as for those typed in the prompt', () => {
    const typed = readSearchLine('-a -e md', promptOptions())
    expect(searchOptionsOf(givenOptions('-a', '-e', 'md'), from)).toEqual(searchOptionsOf(typed, from))
  })

  it.each(['--max-prompt-results', '--content-search-max-size-mb'])(
    'should throw for a number below zero of %s, typed or of a preset, naming it',
    (flag) => {
      for (const line of [`${flag} -3`, `${flag}=-3`, '-p low']) {
        expect(() => {
          const presets = fromLines({ low: `${flag}=-3` })
          return searchOptionsOf(readSearchLine(line, promptOptions()), presets)
        }, line).toThrow(`${flag} takes no number below zero: Got \`-3\`.`)
      }
    }
  )

  it('should throw for a number of results that is not whole, typed or of a preset, naming it', () => {
    for (const line of ['--max-prompt-results 2.5', '-p half']) {
      expect(() => {
        const presets = fromLines({ half: '--max-prompt-results 2.5' })
        return searchOptionsOf(readSearchLine(line, promptOptions()), presets)
      }, line).toThrow('--max-prompt-results takes a whole number: Got `2.5`.')
    }
  })

  it('should say how old the index may be only when it is given, as by a preset', () => {
    const presets = fromLines({ fresh: '--reindex-after-minutes 0.5', low: '--reindex-after-minutes=-3' })
    const read = (line: string) => {
      return searchOptionsOf(readSearchLine(line, promptOptions()), presets)
    }
    expect(read('-p fresh')).toMatchObject({ reindexAfterMinutes: 0.5 })
    expect(read('foo')).not.toHaveProperty('reindexAfterMinutes')
    expect(() => {
      return read('-p low')
    }).toThrow('--reindex-after-minutes takes no number below zero: Got `-3`.')
  })

  it('should take another number that is not whole as it is, and zero', () => {
    const given = readSearchLine('--max-prompt-results 0 --content-search-max-size-mb 0.5', promptOptions())
    expect(searchOptionsOf(given, from)).toMatchObject({ maxPromptResults: 0, contentSearchMaxSizeMb: 0.5 })
  })

  it('should throw for a name that is no preset', () => {
    const given = readSearchLine('-p nosuch', promptOptions())
    expect(() => {
      return searchOptionsOf(given, from)
    }).toThrow('nosuch')
  })
})
