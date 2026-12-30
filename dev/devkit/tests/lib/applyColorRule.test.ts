import { afterEach } from 'vitest'
import { applyColorRule } from '../../src/lib/applyColorRule'
import colors from 'ansi-colors'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

const ESC = String.fromCharCode(27)

describe(applyColorRule.name, () => {
  const colorsEnabled = colors.enabled
  afterEach(() => {
    colors.enabled = colorsEnabled
  })

  it('should follow the terminal and the person: NO_COLOR is off, FORCE_COLOR is on, a terminal or not', () => {
    expect(applyColorRule({}, false)).toBe(false)
    expect(applyColorRule({}, true)).toBe(true)
    expect(applyColorRule({ TERM: 'dumb' }, true)).toBe(false)
    expect(applyColorRule({ NO_COLOR: '1' }, true)).toBe(false)
    expect(applyColorRule({ NO_COLOR: '1', FORCE_COLOR: '1' }, true)).toBe(false)
    expect(applyColorRule({ FORCE_COLOR: '1' }, false)).toBe(true)
    expect(applyColorRule({ FORCE_COLOR: '0' }, true)).toBe(false)
  })

  it('should give colored lines on a terminal and plain lines in a pipe', () => {
    applyColorRule({}, true)
    expect(colors.green('x')).toContain(ESC)
    applyColorRule({}, false)
    expect(colors.green('x')).toBe('x')
  })
})
