import assert from 'node:assert'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getDefaultBrowserWindows } from '../src/getDefaultBrowserWindows'
import { getOS } from '../src/getOS'
import { it } from 'vitest'
import { openInDefaultBrowserCommand } from '../src/openInDefaultBrowserCommand'
import { vi } from 'vitest'

vi.mock('../src/getOS', () => {
  return { getOS: vi.fn() }
})
vi.mock('../src/getDefaultBrowserWindows', () => {
  return { getDefaultBrowserWindows: vi.fn() }
})

const START_CHROME = 'set "NoDefaultCurrentDirectoryInExePath=1"&start "" chrome'

const onOS = (os: ReturnType<typeof getOS>) => {
  return vi.mocked(getOS).mockReturnValue(os)
}

describe(openInDefaultBrowserCommand.name, () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(getDefaultBrowserWindows).mockReturnValue({ name: 'Chrome', run: 'chrome', id: 'com.google.chrome' })
  })

  it('examples', () => {
    expect(() => {
      onOS('osx')
      assert.strictEqual(
        openInDefaultBrowserCommand('https://example.com'),
        'open "https://example.com/"',
        'macOS'
      )
    }).not.toThrow()
  })

  it.each([
    ['windows', START_CHROME],
    ['osx', 'open'],
    ['linux', 'xdg-open'],
  ] as const)('should give the command of %s, with a URL and without', (os, command) => {
    onOS(os)
    expect(openInDefaultBrowserCommand()).toBe(command)
    expect(openInDefaultBrowserCommand('https://example.com/?a=1&b=2')).toBe(
      `${command} "https://example.com/?a=1&b=2"`
    )
  })

  it('should ask for the browser on Windows only', () => {
    onOS('linux')
    openInDefaultBrowserCommand()
    expect(getDefaultBrowserWindows).not.toHaveBeenCalled()
  })

  it('should keep cmd from starting a program in the cwd that is named as the browser', () => {
    onOS('windows')
    expect(openInDefaultBrowserCommand()).toMatch(/^set "NoDefaultCurrentDirectoryInExePath=1"&start /)
  })

  it('should throw for an unknown OS', () => {
    onOS('unknown')
    expect(() => {
      return openInDefaultBrowserCommand()
    }).toThrow('Unknown OS: unknown')
  })

  describe.each(['windows', 'osx', 'linux'] as const)('what it accepts on %s', (os) => {
    beforeEach(() => {
      onOS(os)
    })

    it.each([
      ['http://example.com/a', 'http://example.com/a'],
      ['HTTPS://Example.com', 'https://example.com/'],
      ['https://user:pass@example.com/', 'https://user:pass@example.com/'],
      ['http://localhost:3000/#a', 'http://localhost:3000/#a'],
    ])('should accept %s', (url, normalized) => {
      expect(openInDefaultBrowserCommand(url).endsWith(` "${normalized}"`)).toBe(true)
    })

    it.each([
      'file:///System/Applications/Calculator.app',
      'javascript:alert(1)',
      'ftp://example.com/',
      'ms-settings:display',
      'localhost:3000',
      'example.com',
      '/etc/passwd',
      './a.html',
      String.raw`C:\Windows\System32\calc.exe`,
      String.raw`\\server\share`,
      '//server/share',
      '--gpu-launcher=calc',
      ' /prefetch',
      '-a Calculator',
      'https://',
      ' ',
      '',
    ])('should refuse "%s"', (url) => {
      expect(() => {
        return openInDefaultBrowserCommand(url)
      }).toThrow(`Not an http: or https: URL: ${url}`)
    })
  })

  describe('a URL a shell would read more into', () => {
    it.each([
      ['a space', ' https://x/a b ', 'https://x/a%20b'],
      ['a tab and line breaks', 'ht\ntps://x/a\tb\r\nc', 'https://x/abc'],
      ['a control character', 'https://x/a\0b\u0085', 'https://x/a%00b%C2%85'],
      ['a backslash', String.raw`https:\\x\a`, 'https://x/a'],
      ['a quote', 'https://x/"?"#"', 'https://x/%22?%22#%22'],
      ['a quote in the user info', 'https://a":b"@x/', 'https://a%22:b%22@x/'],
      ['a quote in the host', 'https://a"&calc&"b/', 'https://a%22&calc&%22b/'],
      ['an encoded quote in the host', 'https://a%22&calc&%22b/', 'https://a%22&calc&%22b/'],
    ])('should leave nothing of %s to the shell', (_, url, normalized) => {
      onOS('linux')
      expect(openInDefaultBrowserCommand(url)).toBe(`xdg-open "${normalized}"`)
      onOS('windows')
      expect(openInDefaultBrowserCommand(url)).toBe(`${START_CHROME} "${normalized.replaceAll('%', '"^%"')}"`)
    })

    it.each(['osx', 'linux'] as const)('should escape what sh expands between quotes on %s', (os) => {
      onOS(os)
      expect(openInDefaultBrowserCommand('https://$(a)%60b%60/?$(a)`b`\\')).toContain(
        String.raw`"https://\$(a)\`b\`/?\$(a)\`b\`\\"`
      )
    })

    it.each([
      ['https://x/%PATH%', String.raw`"https://x/"^%"PATH"^%""`],
      ['https://x/?a\\%20', String.raw`"https://x/?a\\"^%"20"`],
      ['https://x/#a\\', String.raw`"https://x/#a\\"`],
      ['https://x/!PATH!', String.raw`"https://x/"^%"21PATH"^%"21"`],
      ['https://!PATH!/', String.raw`"https://"^%"21path"^%"21/"`],
    ])('should keep cmd from expanding %s', (url, quoted) => {
      onOS('windows')
      expect(openInDefaultBrowserCommand(url)).toBe(`${START_CHROME} ${quoted}`)
    })
  })
})
