import { Command } from '@bemoje/cli/Command'
import { afterAll } from 'vitest'
import { config } from '../src/config'
import { createApp } from './helpers/createApp'
import { ofSearch } from './helpers/createApp'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { testDir } from './helpers/createApp'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'
import upath from 'upath'

// parsing a command line makes the app ready, and presets cannot be used before
// that
function appOf(content: object) {
  const app = createApp(content)
  app.parse()
  return app.presets
}

describe(`${config.name}() presets assertValid`, () => {
  afterAll(() => {
    return removeWhenFree(testDir)
  })

  it('should pass a config whose presets can all be read', () => {
    const of = appOf({ presets: ofSearch({ ts: '-e ts tsx -n', docs: '-p ts -e md -f docs' }) })
    expect(() => {
      return of.assertValid()
    }).not.toThrow()
  })

  it('should throw for the default first, then for a preset that is not named by any', () => {
    const of = appOf({ presets: ofSearch({ bad: 'src' }), defaults: { 'app search': { presets: ['gone'] } } })
    expect(() => {
      return of.assertValid()
    }).toThrow('The default of --presets cannot be parsed')
    const other = appOf({ presets: ofSearch({ bad: 'src' }) })
    expect(() => {
      return other.assertValid()
    }).toThrow('The preset bad has an argument too many: src')
  })

  it('should name the source of a default that is not of the config', () => {
    const filepath = upath.join(testDir, 'source', 'config.json')
    fs.outputJsonSync(filepath, { defaults: { 'app search': { presets: ['gone'] } } })
    const cli = new Command('app')
      .use((cmd, pluginBuilder) => {
        pluginBuilder.addValueSource({
          name: 'environment',
          valueFor: ({ long }) => {
            return long === 'presets' ? ['other'] : undefined
          },
        })
        return cmd
      })
      .use(
        config({
          filepath,
          history: { dirpath: upath.join(testDir, 'source', 'history') },
          defaults: true,
          presets: true,
        })
      )
      .addCommand('search', (cmd) => {
        return cmd.addOption('-e, --ext [exts...]')
      })
    cli.parseArgv([])
    expect(() => {
      return cli.plugins.config.presetsOf(cli.commands.search).assertValid()
    }).toThrow('The default of --presets from environment cannot be parsed: There is no preset other')
  })

  it('should throw for presets that name each other', () => {
    const of = appOf({ presets: ofSearch({ a: '-p b', b: '-p a' }) })
    expect(() => {
      return of.assertValid()
    }).toThrow('names itself: a > b > a.')
  })

  it('should check the lines that it is handed', () => {
    const of = appOf({})
    expect(() => {
      return of.ofLines({ bad: 'src' }).assertValid()
    }).toThrow('The preset bad has an argument too many: src')
  })
})
