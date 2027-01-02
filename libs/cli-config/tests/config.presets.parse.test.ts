import { afterAll } from 'vitest'
import { config } from '../src/config'
import { createApp } from './helpers/createApp'
import { ofSearch } from './helpers/createApp'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { optionValuesOf } from '@bemoje/cli/optionValuesOf'
import { testDir } from './helpers/createApp'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

describe(`${config.name}() presets parse`, () => {
  afterAll(() => {
    return removeWhenFree(testDir)
  })

  it('should give the options of a line, names of presets kept', () => {
    const app = createApp({ presets: ofSearch({ ts: '-e ts' }) })
    app.parse()
    expect(optionValuesOf(app.presets.parse('The line', '-p ts -f a').options)).toEqual({
      presets: ['ts'],
      filepath: ['a'],
    })
  })

  it('should begin an error with what the line is, and read by the lines that it is handed', () => {
    const app = createApp()
    app.parse()
    expect(() => {
      return app.presets.ofLines({}).parse('The old line', 'src')
    }).toThrow('The old line has an argument too many: src')
    expect(app.presets.ofLines({ a: '' }).parse('The old line', '-p a').options).toHaveLength(1)
  })
})
