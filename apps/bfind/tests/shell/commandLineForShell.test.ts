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
    expect(commandLineForShell(['--glob', `it's`, '--content-regex', '/a/i'], 'bash')).toBe(
      `bfind --glob 'it'\\''s' --content-regex /a/i`
    )
    expect(commandLineForShell(['--glob', `it's`], 'powershell')).toBe(`bfind --glob 'it''s'`)
  })

  describe('in Git Bash, which makes a path of a word with a slash', () => {
    beforeEach(() => {
      os.isWindows = true
    })

    it('should escape the slashes of a regex of the content', () => {
      expect(commandLineForShell(['--content-regex', '/a/i', '!/b/c/', '^/d', '--absolute'], 'bash')).toBe(
        `bfind --content-regex '\\/a/i' '!\\/b\\/c/' '^\\/d' --absolute`
      )
      expect(commandLineForShell(['--content-regex', '\\d:.\\d'], 'bash')).toBe(
        `bfind --content-regex '(?:)\\d:.\\d'`
      )
      // the regexes of the path are written the same way
      expect(commandLineForShell(['--regex', '/src/x', '!^/d'], 'bash')).toBe(`bfind --regex '\\/src/x' '!^\\/d'`)
      expect(commandLineForShell(['--content-regex=-x/a', '/b/'], 'bash')).toBe(
        `bfind '--content-regex=-x\\/a' '\\/b/'`
      )
    })

    it('should write a glob and a directory with backslashes, which bfind reads as slashes', () => {
      const words = ['--glob', '/src/*.ts', '!/a', '--cwd', 'C:/x', '--glob=-/a']
      expect(commandLineForShell(words, 'bash')).toBe(
        `bfind --glob '\\src\\*.ts' '!\\a' --cwd 'C:\\x' '--glob=-\\a'`
      )
    })

    it('should leave a launch command as it is, which is started as it is written', () => {
      expect(commandLineForShell(['--open', '/usr/bin/vim', '--glob', '/a'], 'bash')).toBe(
        `bfind --open /usr/bin/vim --glob '\\a'`
      )
    })

    it('should leave the names of presets as they are', () => {
      expect(commandLineForShell(['--presets', '@a/b', 'c/d', '--presets=@a/b'], 'bash')).toBe(
        'bfind --presets @a/b c/d --presets=@a/b'
      )
    })

    it('should quote each word that a shell would run, of any option', () => {
      expect(commandLineForShell(['--open', '$(x)', '--clip', 'command', '--glob', `a;b`], 'bash')).toBe(
        `bfind --open '$(x)' --clip command --glob 'a;b'`
      )
      expect(commandLineForShell(['--open', '', '--presets', 'a b'], 'powershell')).toBe(
        `bfind --open '' --presets 'a b'`
      )
    })

    it('should leave a word that it leaves, and all for PowerShell', () => {
      expect(commandLineForShell(['--glob', 'src/a.ts', './b', '--content-regex', 'a/b', '^a'], 'bash')).toBe(
        `bfind --glob src/a.ts ./b --content-regex a/b '^a'`
      )
      expect(commandLineForShell(['--content-regex', '/a/i'], 'powershell')).toBe('bfind --content-regex /a/i')
    })
  })
})
