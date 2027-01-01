import { afterAll } from 'vitest'
import { createApp } from './helpers/createApp'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { optionValuesOf } from '@bemoje/cli/optionValuesOf'
import { presetsOf } from '../src/presetsOf'
import { testDir } from './helpers/createApp'

describe(`${presetsOf.name}().read`, () => {
  afterAll(() => {
    return fs.removeSync(testDir)
  })

  it('should give the options of a line, names of presets kept', () => {
    const app = createApp({ presets: { ts: '-e ts' } })
    app.parse()
    expect(optionValuesOf(presetsOf(app.cli).read('The line', '-p ts -f a'))).toEqual({
      presets: ['ts'],
      filepath: ['a'],
    })
  })

  it('should begin an error with what the line is, and read by the lines that it is handed', () => {
    const app = createApp()
    app.parse()
    expect(() => {
      return presetsOf(app.cmd, {}).read('The old line', 'src')
    }).toThrow('The old line has src')
    expect(presetsOf(app.cmd, { a: '' }).read('The old line', '-p a')).toHaveLength(1)
  })
})
