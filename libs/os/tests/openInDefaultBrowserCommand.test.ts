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
      assert.strictEqual(openInDefaultBrowserCommand('https://example.com'), 'open "https://example.com"', 'macOS')
    }).not.toThrow()
  })

  it.each([
    ['windows', 'start "" chrome'],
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

  it('should throw for an unknown OS', () => {
    onOS('unknown')
    expect(() => {
      return openInDefaultBrowserCommand()
    }).toThrow('Unknown OS: unknown')
  })

  describe('a URL a shell would read more into', () => {
    it.each(['windows', 'osx', 'linux'] as const)('should encode quotes and control characters on %s', (os) => {
      onOS(os)
      expect(openInDefaultBrowserCommand(' https://x/"a\nb\0 ')).toMatch(/ "https:\/\/x\/.*22a.*0Ab.*00"$/)
    })

    it.each(['osx', 'linux'] as const)('should escape what sh expands between quotes on %s', (os) => {
      onOS(os)
      expect(openInDefaultBrowserCommand('https://x/$(a)`b`\\')).toContain(String.raw`"https://x/\$(a)\`b\`\\"`)
    })

    it.each([
      ['https://x/%PATH%', String.raw`"https://x/"^%"PATH"^%""`],
      ['https://x/a\\%20', String.raw`"https://x/a\\"^%"20"`],
      ['https://x/a\\', String.raw`"https://x/a\\"`],
    ])('should keep cmd from expanding %s', (url, quoted) => {
      onOS('windows')
      expect(openInDefaultBrowserCommand(url)).toBe(`start "" chrome ${quoted}`)
    })

    it.each([
      ['windows', '--gpu-launcher=calc'],
      ['windows', ' /prefetch'],
      ['osx', '-a Calculator'],
      ['linux', '--help'],
    ] as const)('should refuse on %s what would be an option: %s', (os, url) => {
      onOS(os)
      expect(() => {
        return openInDefaultBrowserCommand(url)
      }).toThrow('Not a URL')
    })
  })
})
