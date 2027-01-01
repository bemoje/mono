import { CONFIG_FILEPATH } from '../src/constants'
import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { runCli } from '@bemoje/cli/runCli'
import upath from 'upath'
import { vi } from 'vitest'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

await vi.hoisted(async () => {
  await (await import('./helpers/useTempAppData')).useTempAppData()
})

// What only a search, a build of the index or a prompt needs: a test fails
// where it is loaded
vi.mock('../src/actions/search/startSearch', failsToLoad)
vi.mock('../src/actions/buildIndex/buildIndex', failsToLoad)
vi.mock('../src/actions/shell/installShellWrapper', failsToLoad)
vi.mock('@clack/prompts', failsToLoad)
vi.mock('@bemoje/run/runProgram', failsToLoad)

// loaded here once, which the first test would else wait for
await import('../src/cli')

function failsToLoad(): never {
  throw new Error('It is loaded at a Tab.')
}

const DATA_DIRPATH = upath.dirname(CONFIG_FILEPATH)

/** Every file below the directory of bfind, with its text and when it was written. */
function writtenByBfind(): Record<string, string> {
  const paths = fs.existsSync(DATA_DIRPATH)
    ? fs.readdirSync(DATA_DIRPATH, { recursive: true, encoding: 'utf8' })
    : []
  return Object.fromEntries(
    paths.map((path) => {
      const filepath = upath.join(DATA_DIRPATH, path)
      const stat = fs.statSync(filepath)
      return [path, stat.isFile() ? `${stat.mtimeMs} ${fs.readFileSync(filepath, 'utf8')}` : 'a directory']
    })
  )
}

/** What a Tab writes to stdout: bfind is as it is when it starts. */
async function atTab(...words: string[]): Promise<string> {
  vi.resetModules()
  const { cli } = await import('../src/cli')
  const write = vi.spyOn(process.stdout, 'write').mockReturnValue(true)
  await runCli(cli, { argv: ['completion', 'candidates', '--at-tab', 'bash', '--', ...words] })
  const written = write.mock.calls.join('')
  write.mockRestore()
  return written
}

describe('a Tab of bfind', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    return removeWhenFree(DATA_DIRPATH)
  })

  it.each([
    ['no config', undefined, ''],
    ['a config', { presets: { docs: '--ext md' } }, 'docs'],
    ['a config of an earlier shape', { defaultOptions: { ext: ['.ts'] }, presets: { docs: '-e md' } }, 'docs'],
    ['a config with a mistake', { presets: { docs: 5 }, defaults: { 'bfind search': { ext: 1 } } }, ''],
    ['a config that is no JSON', '{ "presets"', ''],
  ])('should write no file and no error with %s, and load nothing of a search', async (_what, config, names) => {
    if (config) {
      fs.outputFileSync(CONFIG_FILEPATH, typeof config === 'string' ? config : JSON.stringify(config))
    }
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const before = writtenByBfind()
    expect(await atTab('ind')).toMatch(/^index\t/)
    expect((await atTab('--presets', '')).split('\t')[0]).toBe(names)
    expect(writtenByBfind()).toEqual(before)
    expect(error).not.toHaveBeenCalled()
    expect(process.exitCode).toBeUndefined()
  })
})
