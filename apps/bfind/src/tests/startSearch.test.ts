import { CONFIG_FILEPATH } from '../constants'
import { Command } from '@bemoje/cli/Command'
import { SEARCH_HISTORY_FILEPATH } from '../constants'
import { afterAll } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { startSearch } from '../actions/search/startSearch'
import { vi } from 'vitest'

const appData = await vi.hoisted(async () => {
  return (await import('./helpers/useTempAppData')).useTempAppData()
})

/** How the search was started: no prompt and no search in a test. */
const started = vi.hoisted(() => {
  return { interactiveSearch: vi.fn(), printSearch: vi.fn() }
})

vi.mock('../actions/search/prompt/interactiveSearch', () => {
  return { interactiveSearch: started.interactiveSearch }
})
vi.mock('../actions/search/printSearch', () => {
  return { printSearch: started.printSearch }
})

const cli = new Command('bfind').addOption('-D, --debug').addCommand('search', (cmd) => {
  return cmd
    .addAliases('s')
    .addArgument('[terms...]', { description: 'Terms of the path.' })
    .addOption('-p, --path [terms...]')
    .addOption('-f, --file [terms...]')
    .addOption('-c, --cwd [dir]', { implicitValue: '.' })
    .addOption('-R, --relative')
    .addOption('-l, --last')
    .addOption('-I, --no-interactive')
    .setAction((_terms, _opts, ctx) => {
      return startSearch(ctx)
    })
})

const search = (...words: string[]) => {
  return cli.parseArgv(['s', ...words]).execute()
}

/** What the prompt was started with typed. */
const typed = () => {
  return started.interactiveSearch.mock.calls[0][1]
}

describe(startSearch.name, () => {
  beforeEach(() => {
    fs.emptyDirSync(appData)
    fs.outputJsonSync(CONFIG_FILEPATH, { maxResults: 7 })
    started.interactiveSearch.mockReset()
    started.printSearch.mockReset()
  })

  it('should open the prompt with nothing typed when nothing is given', async () => {
    await search()
    expect(typed()).toBe('')
    expect(started.printSearch).not.toHaveBeenCalled()
  })

  it('should open the prompt with the config, and the command line typed with a space after it', async () => {
    await search('src', 'index.ts', '-f', 'useMemo')
    expect(typed()).toBe('src index.ts -f useMemo ')
    expect(started.interactiveSearch.mock.calls[0][0]).toMatchObject({ maxResults: 7 })
  })

  it('should type the implicit value of an option that is given none', async () => {
    await search('-c', '-R', 'src')
    expect(typed()).toBe('-c . -R src ')
  })

  it('should not type the options that the prompt does not read', async () => {
    await search('src', '--debug', '-l', '-R', '-D')
    expect(typed()).toBe('src -R ')
  })

  it('should type what was searched last before what is given, when asked for the last', async () => {
    fs.outputFileSync(SEARCH_HISTORY_FILEPATH, 'first\nsrc index\n')
    await search('--last', '-f', 'useMemo')
    expect(typed()).toBe('src index -f useMemo ')
  })

  it('should type only what is given when the last is asked for and nothing was searched', async () => {
    await search('-l', 'src')
    expect(typed()).toBe('src ')
  })

  it('should give the prompt how to read what is typed, and the help of the options it reads', async () => {
    await search()
    const { parse, help } = started.interactiveSearch.mock.calls[0][2]
    expect(parse(['src', '-f', 'x', '-c'])).toEqual({ path: ['src'], file: ['x'], cwd: '.' })
    // Not those that say how the search is started, nor those of bfind itself
    expect(parse(['-l', '-I', '-D'])).toEqual({ path: ['-l', '-I', '-D'] })
    expect(help(200).split('\n')).toEqual([
      '  [terms...]             Terms of the path.',
      '  -p, --path [terms...]',
      '  -f, --file [terms...]',
      '  -c, --cwd [dir]',
      '  -R, --relative',
    ])
  })

  it('should search at once, without the prompt, when asked to', async () => {
    await search('src', '-I', '-c', '-f', 'a', 'b')
    expect(started.interactiveSearch).not.toHaveBeenCalled()
    const [config, options] = started.printSearch.mock.calls[0]
    expect(config).toMatchObject({ maxResults: 7 })
    expect(options).toEqual({ path: ['src'], cwd: '.', file: ['a', 'b'] })
  })
})
