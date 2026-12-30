import assert from 'assert'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getDefaultBrowserWindows } from '../src/getDefaultBrowserWindows'
import { it } from 'vitest'
import { runProgramSync } from '@bemoje/run/runProgramSync'
import { vi } from 'vitest'

vi.mock('@bemoje/run/runProgramSync', () => {
  return { runProgramSync: vi.fn() }
})

const mockRun = vi.mocked(runProgramSync)
const regOutput = (stdout: string) => {
  return mockRun.mockReturnValue({ stdout } as never)
}

describe(getDefaultBrowserWindows.name, () => {
  beforeEach(() => {
    return vi.clearAllMocks()
  })

  it('examples', () => {
    regOutput('ProgId    REG_SZ    ChromeHTML')
    const browser = getDefaultBrowserWindows()
    assert.strictEqual(browser.name, 'Chrome', 'browser name')
    assert.strictEqual(browser.run, 'chrome', 'browser run command')
  })

  it('should ask the registry with reg, each argument as it is, failing when reg fails', () => {
    regOutput('ProgId    REG_SZ    ChromeHTML')
    getDefaultBrowserWindows()
    expect(mockRun).toHaveBeenCalledWith('reg', [
      'QUERY',
      'HKEY_CURRENT_USER\\Software\\Microsoft\\Windows\\Shell\\Associations\\UrlAssociations\\http\\UserChoice',
      '/v',
      'ProgId',
    ])
  })

  it.each([
    ['ChromeHTML', { name: 'Chrome', run: 'chrome', id: 'com.google.chrome' }],
    ['MSEdgeHTM', { name: 'Edge', run: 'msedge', id: 'com.microsoft.edge' }],
    ['FirefoxURL', { name: 'Firefox', run: 'firefox', id: 'org.mozilla.firefox' }],
    ['BraveHTML', { name: 'Brave', run: 'brave', id: 'com.brave.Browser' }],
    ['IE.HTTP', { name: 'Internet Explorer', run: 'iexplore', id: 'com.microsoft.ie' }],
  ])('should give the browser of %s', (progId, browser) => {
    regOutput(`\r\nHKEY_CURRENT_USER\\...\\UserChoice\r\n    ProgId    REG_SZ    ${progId}\r\n\r\n`)
    expect(getDefaultBrowserWindows()).toEqual(browser)
  })

  it('should throw when reg gives no ProgId', () => {
    regOutput('Invalid output without ProgId')
    expect(() => {
      return getDefaultBrowserWindows()
    }).toThrow('Cannot find Windows browser in stdout')
  })

  it('should throw for a browser it does not know', () => {
    regOutput('ProgId    REG_SZ    UnknownBrowserHTML')
    expect(() => {
      return getDefaultBrowserWindows()
    }).toThrow('Unknown browser ID: UnknownBrowserHTML')
  })
})
