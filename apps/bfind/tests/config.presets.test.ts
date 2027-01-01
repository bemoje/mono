import { cli } from '../src/cli'
import { beforeAll } from 'vitest'
import { CONFIG_FILEPATH } from '../src/constants'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { promptOptionsOf } from '../src/actions/search/promptOptionsOf'
import { vi } from 'vitest'
import { emptyWhenFree } from './helpers/emptyWhenFree'

const appData = await vi.hoisted(async () => {
  return (await import('./helpers/useTempAppData')).useTempAppData()
})

describe('the presets of bfind', () => {
  // the config is made of the commands
  beforeAll(() => {
    cli.renderHelp()
  })

  beforeEach(() => {
    return emptyWhenFree(appData)
  })
  afterEach(() => {
    return vi.unstubAllEnvs()
  })

  const withConfig = (config: object) => {
    fs.outputJsonSync(CONFIG_FILEPATH, config)
  }

  it('should be of the options of a search, and neither -l nor -s', () => {
    expect(
      promptOptionsOf(cli.commands.search).map((option) => {
        return option.name
      })
    ).toEqual([
      'filepath',
      'basename',
      'ext',
      'cwd',
      'caseInsensitive',
      'text',
      'lineNumbers',
      'contentSearchMaxSizeMb',
      'absolute',
      'interactive',
      'maxPromptResults',
      'open',
      'pipe',
      'clip',
      'presets',
    ])
  })

  it('should hold each option that a config of before had as a setting', () => {
    const line =
      '--no-case-insensitive --max-prompt-results 3 --content-search-max-size-mb 0.5 --reindex-after-minutes 0'
    withConfig({ presets: { all: line } })
    expect(() => {
      return cli.commands.search.plugins.presets.assertValid()
    }).not.toThrow()
  })

  it.each([
    ['-A', 'Write -a for -A.'],
    ['-I', 'Write --no-interactive for -I.'],
    ['-N', 'Write --no-line-numbers for -N.'],
    ['--action print', 'Write --open, --pipe or --clip [paths|command] for --action.'],
    ['-a=copyPaths', '-a is --absolute now: --open, --pipe and --clip [paths|command] are the actions.'],
    ['-a openInEditor', '-a is --absolute now: write --open code, or your editor for -a openInEditor.'],
    ['-t x -a copyPaths', '-a is --absolute now: write --clip paths for -a copyPaths.'],
    ['+docs', 'Write -p docs for +docs.'],
    ['-R', 'Remove -R: paths are relative to the current working directory'],
  ])('should say, for a preset with %s, what to write in its place', (line, hint) => {
    withConfig({ presets: { old: line } })
    expect(() => {
      return cli.commands.search.plugins.presets.assertValid()
    }).toThrow('The preset old')
    expect(() => {
      return cli.commands.search.plugins.presets.assertValid()
    }).toThrow(hint)
  })

  it.each([
    ['--max-prompt-results', '2.5', '--max-prompt-results takes a whole number: Got `2.5`.'],
    ['--max-prompt-results', '-1', '--max-prompt-results takes no number below zero: Got `-1`.'],
    ['--content-search-max-size-mb', '-1', '--content-search-max-size-mb takes no number below zero'],
    ['--reindex-after-minutes', '-1', '--reindex-after-minutes takes no number below zero'],
  ])('should save no preset with %s %s, which its option refuses', async (flag, value, message) => {
    withConfig({ presets: {} })
    for (const words of [
      ['presets', 'set', 'x', `${flag}=${value}`],
      ['src', `${flag}=${value}`, '--save-preset', 'x'],
    ]) {
      await expect(cli.parseArgv(words).execute(), words.join(' ')).rejects.toThrow(message)
    }
    expect(fs.readJsonSync(CONFIG_FILEPATH).presets).toEqual({})
  })

  it('should not save a regex that Git Bash made a path', async () => {
    vi.stubEnv('MSYSTEM', 'MINGW64')
    await expect(cli.parseArgv(['presets', 'set', 'x', '-t', 'C:/x']).execute()).rejects.toThrow(
      'Git Bash made a regex a path: C:/x.'
    )
  })
})
