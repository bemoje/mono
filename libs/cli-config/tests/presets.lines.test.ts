import { afterAll } from 'vitest'
import { createApp } from './helpers/createApp'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { presets } from '../src/presets'
import { testDir } from './helpers/createApp'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

describe(`${presets.name}() lines`, () => {
  afterAll(() => {
    return removeWhenFree(testDir)
  })

  it('should have the line of each preset by its name, as the file has it at each call', () => {
    const app = createApp({ presets: { a: '-n' } })
    app.parse()
    const plugin = app.cmd.plugins.presets
    expect(plugin.lines).toEqual({ a: '-n' })
    fs.writeJsonSync(app.filepath, { presets: { b: '-n' } })
    expect(plugin.lines).toEqual({ b: '-n' })
    expect(plugin.read('The line', '-p b')).toHaveLength(1)
    expect(() => {
      return plugin.read('The line', '-p a')
    }).toThrow('Got `a`')
  })

  it('should keep the lines of one reading, and take those that it is handed without reading the file', () => {
    const app = createApp({ presets: { a: '-n' } })
    app.parse()
    const plugin = app.cmd.plugins.presets
    const ofNow = plugin.ofLines(plugin.lines)
    fs.writeFileSync(app.filepath, '{')
    expect(ofNow.lines).toEqual({ a: '-n' })
    expect(ofNow.read('The line', '-p a')).toHaveLength(1)
    expect(plugin.ofLines({ b: '' }).lines).toEqual({ b: '' })
  })

  it('should throw before the commands are complete', () => {
    const { cmd } = createApp()
    expect(() => {
      return cmd.plugins.presets.lines
    }).toThrow('The config file of `app` is there once its commands are complete.')
  })
})
