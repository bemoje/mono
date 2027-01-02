import type { ParsedInput } from '@bemoje/cli/ParsedInput'
import { afterAll } from 'vitest'
import { config } from '../src/config'
import { afterEach } from 'vitest'
import { createApp } from './helpers/createApp'
import { ofSearch } from './helpers/createApp'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { testDir } from './helpers/createApp'
import upath from 'upath'
import { vi } from 'vitest'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

const NAMED = 'only a command line that names it'
const BY_DEFAULT = 'app search when no preset is named, and a command line that names it'
const UNKNOWN = 'cannot be parsed: Unknown option --nonsense'
const everyRun = () => {
  return true
}

describe(`${config.name}() presets in config check`, () => {
  afterAll(() => {
    return removeWhenFree(testDir)
  })
  afterEach(() => {
    process.exitCode = undefined
  })

  const linesOf = async (...args: Parameters<typeof createApp>) => {
    return (await createApp(...args).run('config', 'check')).split('\n')
  }

  it('should list a preset that cannot be read, which stops only what names it', async () => {
    const app = createApp({ presets: ofSearch({ old: '--nonsense', ok: '--ext md' }) })
    expect(await app.run('config', 'check')).toBe(
      `presets/app search/old: The preset old ${UNKNOWN} (stops ${NAMED})`
    )
    expect(process.exitCode).toBe(1)
    await expect(app.run('search', '-f', 'a')).resolves.toBe('')
    await expect(app.run('search', '-p', 'ok')).resolves.toBe('')
    await expect(app.run('search', '-p', 'old')).rejects.toThrow(`The preset old ${UNKNOWN}`)
  })

  it('should give the hint of the app after what is stopped', async () => {
    const hintFor = (word: string) => {
      return `Write -e for ${word}.`
    }
    expect(await linesOf({ presets: ofSearch({ old: '--nonsense' }) }, { hintFor })).toEqual([
      `presets/app search/old: The preset old ${UNKNOWN} (stops ${NAMED})`,
      'Write -e for --nonsense.',
    ])
  })

  it('should say that every run is stopped, of a command that reads every preset', async () => {
    const content = { presets: ofSearch({ old: '--nonsense' }), defaults: { 'app search': { presets: ['gone'] } } }
    expect(await linesOf(content, { parsesEveryPreset: everyRun })).toEqual([
      `presets/app search/old: The preset old ${UNKNOWN} (stops app search)`,
      expect.stringMatching(/^defaults\/app search\/presets: The default of --presets .+ \(stops app search\)$/),
    ])
  })

  it('should say that the default of --presets names it, also through another', async () => {
    const app = createApp({
      presets: ofSearch({ docs: '--presets old', old: '--nonsense', apart: '-x' }),
      defaults: { 'app search': { presets: ['docs'] } },
    })
    expect((await app.run('config', 'check')).split('\n')).toEqual([
      `presets/app search/old: The preset old ${UNKNOWN} (stops ${BY_DEFAULT})`,
      `presets/app search/apart: The preset apart cannot be parsed: Unknown option -x (stops ${NAMED})`,
    ])
    await expect(app.run('search', '-f', 'a')).rejects.toThrow(`The preset old ${UNKNOWN}`)
  })

  it('should list a default of --presets that names none, and stop what it says', async () => {
    const app = createApp({ presets: ofSearch({ a: '' }), defaults: { 'app search': { presets: ['gone', 'a'] } } })
    const printed = await app.run('config', 'check')
    expect(printed).toMatch(/^defaults\/app search\/presets: The default of --presets cannot be parsed: /)
    expect(printed).toContain('(stops app search when no preset is named)')
    await expect(app.run('search')).rejects.toThrow('The default of --presets cannot be parsed')
    await expect(app.run('search', '-p', 'a')).resolves.toBe('')
  })

  it('should list each preset of a circle, once, and not one that only names one of them', async () => {
    const lines = await linesOf({
      presets: ofSearch({ c: '--presets a', a: '--presets b', b: '--presets a', self: '--presets self' }),
    })
    expect(lines).toEqual([
      expect.stringMatching(/^presets\/app search\/a: The preset a names itself: a > b > a\. /),
      expect.stringMatching(/^presets\/app search\/b: The preset b names itself: b > a > b\. /),
      expect.stringMatching(/^presets\/app search\/self: The preset self names itself: self > self\. /),
    ])
  })

  it('should list a preset that names one that does not exist, and no circle', async () => {
    const lines = await linesOf({ presets: ofSearch({ docs: '--presets gone' }) })
    expect(lines).toEqual([expect.stringMatching(/^presets\/app search\/docs: .+`gone`.+ \(stops only /)])
  })

  it('should say once what a circle through a preset that cannot be read meets first', async () => {
    const lines = await linesOf({ presets: ofSearch({ a: '--presets old a', old: '--nonsense' }) })
    expect(lines).toEqual([expect.stringMatching(/^presets\/app search\/old: /)])
  })

  it('should list them among the mistakes of the file, in its order', async () => {
    const app = createApp({
      presets: ofSearch({ first: '--nonsense', second: 2, third: '--presets second' }),
      defaults: { 'app search': { presets: 'x' } },
    })
    const places = (await app.run('config', 'check')).split('\n').map((line) => {
      return line.split(':')[0]
    })
    expect(places).toEqual([
      'presets/app search/first',
      'presets/app search/second',
      'defaults/app search/presets',
    ])
  })

  it('should list a preset with a value that the app refuses, which stops only what names it', async () => {
    const assertValues = vi.fn(({ options }: ParsedInput) => {
      if (
        options.some(({ values }) => {
          return values.includes('no')
        })
      ) {
        throw new Error('Not that.')
      }
    })
    const content = {
      presets: ofSearch({
        bad: '-e no',
        docs: '--presets bad',
        apart: '-e no',
        gone: '--nonsense',
        self: '--presets self -e no',
      }),
      defaults: { 'app search': { presets: ['docs'] } },
    }
    const lines = await linesOf(content, { assertValues, parsesEveryPreset: everyRun })
    expect(lines).toEqual([
      'presets/app search/bad: Not that. (stops app search when no preset is named, and a command line that names it)',
      'presets/app search/apart: Not that. (stops only a command line that names it)',
      `presets/app search/gone: The preset gone ${UNKNOWN} (stops app search)`,
      expect.stringMatching(/^presets\/app search\/self: The preset self names itself: .+ \(stops app search\)$/),
      'presets/app search/self: Not that. (stops only a command line that names it)',
    ])
    // it is not called for a line that cannot be parsed
    expect(assertValues).toHaveBeenCalledTimes(4)
  })

  it('should say what stops of a preset that one command reads every run of and another by its default', async () => {
    const app = createApp(
      {
        presets: { app: { old: '--nonsense', docs: '-p old' } },
        defaults: { 'app search': { presets: ['gone', 'docs'] }, 'app stats': { presets: ['docs'] } },
      },
      {
        parsesEveryPreset: ({ name }) => {
          return name === 'search'
        },
      }
    )
    app.cli.addCommand('stats', (cmd) => {
      return cmd.addOption('--flat')
    })
    const printed = await app.run('config', 'check')
    expect(printed).toContain('(stops app search, app stats when no preset is named)')
    expect(printed).toMatch(/defaults\/app search\/presets: .+ \(stops app search\)/)
  })

  it('should find no preset where there is none to read', async () => {
    const app = createApp('1')
    expect(await app.run('config', 'check')).toMatch(/^the value: Expected object, got 1 \(stops app, [^\n]+\)$/)
  })

  it('should write nothing for the help or the version, also of a config of an earlier shape', async () => {
    const app = createApp()
    const dirpath = upath.dirname(app.filepath)
    const text = '{"presets":{"old":"--nonsense"}}'
    fs.outputFileSync(app.filepath, text)
    for (const argv of [['--help'], ['search', '--help'], ['search', '-p', 'old', '--help'], ['presets', '-h']]) {
      await app.run(...argv)
    }
    await app.run('config')
    await app.run('config', 'check')
    expect(fs.readFileSync(app.filepath, 'utf8')).toBe(text)
    expect(fs.readdirSync(dirpath)).toEqual(['config.json'])
  })
})
