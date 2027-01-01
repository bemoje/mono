import { afterAll } from 'vitest'
import { createApp } from './helpers/createApp'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { presetsCommand } from '../src/presetsCommand'
import { testDir } from './helpers/createApp'

describe(presetsCommand.name, () => {
  afterAll(() => {
    return fs.removeSync(testDir)
  })

  describe('without a subcommand', () => {
    it('should print the default preset, then each preset with its line as it is, also one that cannot be read', async () => {
      const app = createApp({ presets: { docs: '-f docs', x: 'src' }, defaultPreset: '-n' })
      expect(await app.run('presets')).toBe('In every run (defaultPreset): -n\ndocs  -f docs\nx     src')
    })

    it('should say that there is none, and how one is saved', async () => {
      expect(await createApp().run('p')).toBe(
        'There is no preset. Save one with: app presets set <name> <words...>'
      )
    })

    it('should refuse a subcommand that there is none of', async () => {
      await expect(createApp().run('presets', 'nosuch')).rejects.toThrow('Unknown command')
    })
  })

  describe('set', () => {
    it('should save the words, each option as a word of its own, by its long flag', async () => {
      const app = createApp({ presets: { a: '-n' } })
      expect(await app.run('presets', 'set', 'mine', '-netsx', '--text a', '-p', 'a').catch(String)).toContain(
        'Unknown option'
      )
      expect(await app.run('presets', 's', 'mine', '-nets', '-f', 'a b', '-p', 'a')).toBe(
        "Saved the preset mine: --line-numbers --ext ts --filepath 'a b' --presets a"
      )
      expect(app.saved().presets.mine).toBe("--line-numbers --ext ts --filepath 'a b' --presets a")
    })

    it('should replace one of the name, also one that cannot be read', async () => {
      const app = createApp({ presets: { mine: 'src', other: 'src' }, defaultPreset: 'src' })
      await app.run('presets', 'set', 'mine', '-n')
      expect(app.saved().presets).toEqual({ mine: '--line-numbers', other: 'src' })
    })

    it('should refuse a bare word, an unknown option, a name that is none, and a cycle, and save nothing', async () => {
      const app = createApp({ presets: { a: '-n', b: '-p a' } })
      const cases: [string[], string][] = [
        [['mine', 'src'], 'The preset mine has src, which is no option nor the value of one.'],
        [['mine', '--nosuch'], 'The preset mine cannot be read: Unknown option --nosuch'],
        [['mine', '--lineNumbers'], 'Unknown option --lineNumbers. Did you mean --line-numbers?'],
        [['mine', '-p', 'nope'], 'Got `nope`. Accepted values: [`a`,`b`,`mine`]'],
        [['a', '-p', 'b'], 'The preset a names itself: a > b > a.'],
        [['a b', '-n'], 'no whitespace'],
      ]
      for (const [words, message] of cases) {
        await expect(app.run('presets', 'set', ...words), message).rejects.toThrow(message)
      }
      expect(app.saved().presets).toEqual({ a: '-n', b: '-p a' })
    })
  })

  describe('remove', () => {
    it('should remove the preset and say so', async () => {
      const app = createApp({ presets: { a: '-n', b: '-e x' } })
      expect(await app.run('presets', 'remove', 'a')).toBe('Removed the preset a.')
      expect(app.saved().presets).toEqual({ b: '-e x' })
    })

    it('should throw when there is none of the name', async () => {
      await expect(createApp().run('presets', 'r', 'a')).rejects.toThrow('There is no preset a.')
    })

    it('should throw while the default preset or another preset names it, saying which', async () => {
      const app = createApp({ presets: { a: '-n', b: '--nosuch -p a', c: '-e x' }, defaultPreset: '-p a' })
      await expect(app.run('presets', 'r', 'a')).rejects.toThrow(
        'The preset a is named by the defaultPreset and the preset b: change that first.'
      )
      expect(app.saved().presets.a).toBe('-n')
    })

    it('should remove one that only itself or a line that cannot be cut names', async () => {
      const app = createApp({ presets: { a: '-p a', b: "-p a 'x" } })
      await app.run('presets', 'r', 'a')
      expect(app.saved().presets).toEqual({ b: "-p a 'x" })
    })
  })

  describe('default', () => {
    it('should save the words, which may start with a dash', async () => {
      const app = createApp({ presets: { a: '-n' } })
      expect(await app.run('presets', 'default', '-n', '-p', 'a')).toBe(
        'Saved the defaultPreset: --line-numbers --presets a'
      )
      expect(app.saved().defaultPreset).toBe('--line-numbers --presets a')
    })

    it('should print it, as it is, or how one is set', async () => {
      expect(await createApp({ defaultPreset: 'src' }).run('presets', 'd')).toBe('src')
      expect(await createApp().run('presets', 'd')).toBe(
        'There is no defaultPreset. Set one with: app presets default <words...>'
      )
    })

    it('should empty it with --clear, also one that cannot be read', async () => {
      const app = createApp({ defaultPreset: 'src' })
      expect(await app.run('presets', 'default', '--clear')).toBe('Cleared the defaultPreset.')
      expect(app.saved().defaultPreset).toBe('')
    })

    it('should refuse words with --clear, and words that it cannot have', async () => {
      const app = createApp({ defaultPreset: '-n' })
      await expect(app.run('presets', 'd', '--clear', '-n')).rejects.toThrow('takes no words')
      await expect(app.run('presets', 'd', 'src')).rejects.toThrow('The defaultPreset has src')
      await expect(app.run('presets', 'd', '-p', 'nope')).rejects.toThrow('There is no preset nope')
      expect(app.saved().defaultPreset).toBe('-n')
    })

    it('should refuse what the app will not save', async () => {
      const app = createApp(undefined, {
        assertSavable: () => {
          throw new Error('Not that.')
        },
      })
      await expect(app.run('presets', 'd', '-n')).rejects.toThrow('Not that.')
    })
  })
})
