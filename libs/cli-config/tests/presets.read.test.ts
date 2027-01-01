import { afterAll } from 'vitest'
import { createApp } from './helpers/createApp'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { optionValuesOf } from '@bemoje/cli/optionValuesOf'
import { presets } from '../src/presets'
import { testDir } from './helpers/createApp'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

describe(`${presets.name}() read`, () => {
  afterAll(() => {
    return removeWhenFree(testDir)
  })

  it('should give the options of a line, names of presets kept', () => {
    const app = createApp({ presets: { ts: '-e ts' } })
    app.parse()
    expect(optionValuesOf(app.cmd.plugins.presets.read('The line', '-p ts -f a'))).toEqual({
      presets: ['ts'],
      filepath: ['a'],
    })
  })

  it('should begin an error with what the line is, and read by the lines that it is handed', () => {
    const app = createApp()
    app.parse()
    expect(() => {
      return app.cmd.plugins.presets.ofLines({}).read('The old line', 'src')
    }).toThrow('The old line has src')
    expect(app.cmd.plugins.presets.ofLines({ a: '' }).read('The old line', '-p a')).toHaveLength(1)
  })
})
