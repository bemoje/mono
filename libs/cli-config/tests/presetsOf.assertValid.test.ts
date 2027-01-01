import { afterAll } from 'vitest'
import { createApp } from './helpers/createApp'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { presetsOf } from '../src/presetsOf'
import { testDir } from './helpers/createApp'

// its commands complete
function appOf(content: object) {
  const app = createApp(content)
  app.parse()
  return app.cli
}

describe(`${presetsOf.name}().assertValid`, () => {
  afterAll(() => {
    return fs.removeSync(testDir)
  })

  it('should pass a config whose presets can all be read', () => {
    const cli = appOf({ presets: { ts: '-e ts tsx -n', docs: '-p ts -e md -f docs' } })
    expect(() => {
      return presetsOf(cli).assertValid()
    }).not.toThrow()
  })

  it('should throw for the default first, then for a preset that is not named by any', () => {
    const cli = appOf({ presets: { bad: 'src' }, defaults: { 'app search': { presets: ['gone'] } } })
    expect(() => {
      return presetsOf(cli).assertValid()
    }).toThrow('The default of --presets cannot be read')
    const other = appOf({ presets: { bad: 'src' } })
    expect(() => {
      return presetsOf(other).assertValid()
    }).toThrow('The preset bad has src')
  })

  it('should throw for presets that name each other', () => {
    const cli = appOf({ presets: { a: '-p b', b: '-p a' } })
    expect(() => {
      return presetsOf(cli).assertValid()
    }).toThrow('names itself: a > b > a.')
  })

  it('should check the lines that it is handed', () => {
    const cli = appOf({})
    expect(() => {
      return presetsOf(cli, { bad: 'src' }).assertValid()
    }).toThrow('The preset bad has src')
  })
})
