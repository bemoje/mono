import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { readLaunchCommand } from '../../../src/actions/open/readLaunchCommand'

describe(readLaunchCommand.name, () => {
  it('should give the program and its arguments', () => {
    expect(readLaunchCommand('code')).toEqual({ program: 'code', args: [] })
    expect(readLaunchCommand(' code  -n --wait ')).toEqual({ program: 'code', args: ['-n', '--wait'] })
  })

  it('should keep a quoted path with spaces as one word, with its backslashes', () => {
    const program = 'C:\\Program Files\\x\\x.exe'
    for (const quote of ['"', "'"]) {
      expect(readLaunchCommand(`${quote}${program}${quote} -n`)).toEqual({ program, args: ['-n'] })
    }
    expect(readLaunchCommand('C:\\tools\\x.exe')).toEqual({ program: 'C:\\tools\\x.exe', args: [] })
  })

  it('should throw, naming ideLaunchCommand, for a command with no program', () => {
    for (const command of ['', '   ', '""']) {
      expect(() => {
        return readLaunchCommand(command)
      }, `"${command}"`).toThrow('ideLaunchCommand of the config names no program.')
    }
  })
})
