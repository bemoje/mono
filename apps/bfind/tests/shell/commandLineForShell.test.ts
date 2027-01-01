import { beforeEach } from 'vitest'
import { commandLineForShell } from '../../src/shell/commandLineForShell'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { vi } from 'vitest'

const os = vi.hoisted(() => {
  return { isWindows: false }
})

vi.mock('@bemoje/os/isWindows', () => {
  return {
    isWindows: () => {
      return os.isWindows
    },
  }
})

describe(commandLineForShell.name, () => {
  beforeEach(() => {
    os.isWindows = false
  })

  it('should be bfind and each word, quoted for the shell', () => {
    expect(commandLineForShell([], 'bash')).toBe('bfind')
    expect(commandLineForShell(['--filepath', `it's`, '--text', '/a/i'], 'bash')).toBe(
      `bfind --filepath 'it'\\''s' --text /a/i`
    )
    expect(commandLineForShell(['--filepath', `it's`], 'powershell')).toBe(`bfind --filepath 'it''s'`)
  })

  describe('in Git Bash, which makes a path of a word with a slash', () => {
    beforeEach(() => {
      os.isWindows = true
    })

    it('should escape the slashes of a regex of the content', () => {
      expect(commandLineForShell(['--text', '/a/i', '!/b/c/', '^/d', '--absolute'], 'bash')).toBe(
        `bfind --text '\\/a/i' '!\\/b\\/c/' '^\\/d' --absolute`
      )
      expect(commandLineForShell(['--text', '\\d:.\\d'], 'bash')).toBe(`bfind --text '(?:)\\d:.\\d'`)
      expect(commandLineForShell(['--text=-x/a', '/b/'], 'bash')).toBe(`bfind '--text=-x\\/a' '\\/b/'`)
    })

    it('should write a glob and a directory with backslashes, which bfind reads as slashes', () => {
      const words = ['--filepath', '/src/*.ts', '!/a', '--cwd', 'C:/x', '--filepath=-/a']
      expect(commandLineForShell(words, 'bash')).toBe(
        `bfind --filepath '\\src\\*.ts' '!\\a' --cwd 'C:\\x' '--filepath=-\\a'`
      )
    })

    it('should escape the slashes of a regex that is taken out, and of one in the word of its option', () => {
      expect(commandLineForShell(['--no-text', '/a/i', '--no-text=-x/b', '--line-numbers'], 'bash')).toBe(
        `bfind --no-text '\\/a/i' '--no-text=-x\\/b' --line-numbers`
      )
    })

    it('should leave a launch command as it is, which is started as it is written', () => {
      expect(commandLineForShell(['--open', '/usr/bin/vim', '--filepath', '/a'], 'bash')).toBe(
        `bfind --open /usr/bin/vim --filepath '\\a'`
      )
    })

    it('should leave the names of presets as they are', () => {
      expect(commandLineForShell(['--presets', '@a/b', 'c/d', '--presets=@a/b'], 'bash')).toBe(
        'bfind --presets @a/b c/d --presets=@a/b'
      )
    })

    it('should quote each word that a shell would run, of any option', () => {
      expect(commandLineForShell(['--open', '$(x)', '--clip', 'command', '--filepath', `a;b`], 'bash')).toBe(
        `bfind --open '$(x)' --clip command --filepath 'a;b'`
      )
      expect(commandLineForShell(['--open', '', '--presets', 'a b'], 'powershell')).toBe(
        `bfind --open '' --presets 'a b'`
      )
    })

    it('should leave a word that it leaves, and all for PowerShell', () => {
      expect(commandLineForShell(['--filepath', 'src/a.ts', './b', '--text', 'a/b', '^a'], 'bash')).toBe(
        `bfind --filepath src/a.ts ./b --text a/b '^a'`
      )
      expect(commandLineForShell(['--text', '/a/i'], 'powershell')).toBe('bfind --text /a/i')
    })
  })
})
