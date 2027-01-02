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

describe(`${config.name}() presets lines`, () => {
  afterAll(() => {
    return removeWhenFree(testDir)
  })

  it('should have the line of each preset by its name, as the file has it at each call', () => {
    const app = createApp({ presets: ofSearch({ a: '-n' }) })
    app.parse()
    const plugin = app.presets
    expect(plugin.lines).toEqual({ a: '-n' })
    fs.writeJsonSync(app.filepath, { presets: ofSearch({ b: '-n' }) })
    expect(plugin.lines).toEqual({ b: '-n' })
    expect(plugin.parse('The line', '-p b').options).toHaveLength(1)
    expect(() => {
      return plugin.parse('The line', '-p a')
    }).toThrow('Got `a`')
  })

  it('should keep the lines of one reading, and take those that it is handed without reading the file', () => {
    const app = createApp({ presets: ofSearch({ a: '-n' }) })
    app.parse()
    const plugin = app.presets
    const ofNow = plugin.ofLines(plugin.lines)
    fs.writeFileSync(app.filepath, '{')
    expect(ofNow.lines).toEqual({ a: '-n' })
    expect(ofNow.parse('The line', '-p a').options).toHaveLength(1)
    expect(plugin.ofLines({ b: '' }).lines).toEqual({ b: '' })
  })

  it('should throw before the commands are complete', () => {
    const app = createApp()
    expect(() => {
      return app.presets.lines
    }).toThrow('The config file of `app` is there once the app is ready, with all its commands and options.')
  })
})
