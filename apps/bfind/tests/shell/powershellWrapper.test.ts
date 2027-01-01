import { POWERSHELL_WRAPPER } from '../../src/shell/powershellWrapper'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

describe('POWERSHELL_WRAPPER', () => {
  it('should be ASCII, which a terminal of any code page hands on to PowerShell as it is', () => {
    expect(POWERSHELL_WRAPPER).toMatch(/^[\n -~]+$/)
  })

  it('should define bfind, and delete its file and take its variables away whatever happens', () => {
    expect(POWERSHELL_WRAPPER).toMatch(/^function bfind \{/)
    const [, cleanup] = POWERSHELL_WRAPPER.split('finally {')
    expect(cleanup).toContain('[IO.File]::Delete($file)')
    expect(cleanup).toContain('$env:BFIND_COMMAND_FILE = $null')
    expect(cleanup).toContain('$env:BFIND_SHELL = $null')
  })
})
