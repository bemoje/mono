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
    expect(commandLineForShell(['-f', `it's`, '-t', '/a/i'], 'bash')).toBe(`bfind -f 'it'\\''s' -t /a/i`)
    expect(commandLineForShell(['-f', `it's`], 'powershell')).toBe(`bfind -f 'it''s'`)
  })

  describe('in Git Bash, which makes a path of a word with a slash', () => {
    beforeEach(() => {
      os.isWindows = true
    })

    it('should escape the slashes of a regex of the content', () => {
      expect(commandLineForShell(['-t', '/a/i', '!/b/c/', '^/d', '-A'], 'bash')).toBe(
        `bfind -t '\\/a/i' '!\\/b\\/c/' '^\\/d' -A`
      )
      expect(commandLineForShell(['-t', '\\d:.\\d'], 'bash')).toBe(`bfind -t '(?:)\\d:.\\d'`)
      expect(commandLineForShell(['--text=-x/a', '/b/'], 'bash')).toBe(`bfind '--text=-x\\/a' '\\/b/'`)
    })

    it('should write a glob and a directory with backslashes, which bfind reads as slashes', () => {
      expect(commandLineForShell(['-f', '/src/*.ts', '!/a', '-c', 'C:/x', '--filepath=-/a'], 'bash')).toBe(
        `bfind -f '\\src\\*.ts' '!\\a' -c 'C:\\x' '--filepath=-\\a'`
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
      expect(commandLineForShell(['-p', '@a/b', 'c/d', '--presets=@a/b'], 'bash')).toBe(
        'bfind -p @a/b c/d --presets=@a/b'
      )
    })

    it('should quote each word that a shell would run, of any option', () => {
      expect(commandLineForShell(['--open', '$(x)', '--clip', 'command', '--filepath', `a;b`], 'bash')).toBe(
        `bfind --open '$(x)' --clip command --filepath 'a;b'`
      )
      expect(commandLineForShell(['--open', '', '-p', 'a b'], 'powershell')).toBe(`bfind --open '' -p 'a b'`)
    })

    it('should leave a word that it leaves, and all for PowerShell', () => {
      expect(commandLineForShell(['-f', 'src/a.ts', './b', '-t', 'a/b', '^a'], 'bash')).toBe(
        `bfind -f src/a.ts ./b -t a/b '^a'`
      )
      expect(commandLineForShell(['-t', '/a/i'], 'powershell')).toBe('bfind -t /a/i')
    })
  })
})
