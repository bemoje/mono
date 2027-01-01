import { Command } from '@bemoje/cli/Command'
import { afterAll } from 'vitest'
import { createApp } from './helpers/createApp'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { presetsOf } from '../src/presetsOf'
import { testDir } from './helpers/createApp'

describe(presetsOf.name, () => {
  afterAll(() => {
    return fs.removeSync(testDir)
  })

  it('should have the line of each preset by its name, as the file had it, and go by those', () => {
    const app = createApp({ presets: { a: '-n' } })
    app.parse()
    const presets = presetsOf(app.cli)
    expect(presets.lines).toEqual({ a: '-n' })
    expect(presetsOf(app.cmd).lines).toEqual({ a: '-n' })
    fs.writeJsonSync(app.filepath, { presets: {} })
    expect(presets.read('The line', '-p a')).toHaveLength(1)
    expect(presetsOf(app.cli).lines).toEqual({})
  })

  it('should take the lines that it is handed, and not read the file', () => {
    const app = createApp({})
    app.parse()
    fs.writeFileSync(app.filepath, '{')
    expect(presetsOf(app.cli, { a: '-n' }).lines).toEqual({ a: '-n' })
  })

  it('should throw for a CLI without presets, and before the commands are complete', () => {
    expect(() => {
      return presetsOf(new Command('app'))
    }).toThrow('`app` has no presets')
    expect(() => {
      return presetsOf(createApp().cmd, {})
    }).toThrow('`app search` has no presets')
  })
})
