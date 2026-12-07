import { Command } from '../Command'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { vi } from 'vitest'

describe(Command.name, () => {
  beforeEach(() => {
    vi.spyOn(console, 'info').mockImplementation(() => {})
    vi.spyOn(console, 'log').mockImplementation(() => {})
  })

  describe('the action of an option', () => {
    it('should be given as optionAction when its option is given', () => {
      const cmd = new Command('test').addOption('-v, --verbose', { description: 'verbose', action: () => {} })
      expect(cmd.parseArgv(['-v']).optionAction?.name).toBe('verbose')
      expect(cmd.parseArgv([]).optionAction).toBeUndefined()
    })

    it('should run in place of the action of the command, and give what it returns', async () => {
      const action = vi.fn()
      const cmd = new Command('test')
        .addOption('-v, --verbose', { description: 'verbose', action: () => 'printed' })
        .setAction(action)
      expect(await cmd.parseArgv(['-v']).execute()).toBe('printed')
      expect(action).not.toHaveBeenCalled()
    })

    it('should not run for a default value, an empty variadic option or a negated one', () => {
      const cmd = new Command('test')
        .addOption('-i, --include [patterns...]', { description: 'include patterns', action: () => {} })
        .addOption('-c, --color', { description: 'color', defaultValue: true, action: () => {} })
      expect(cmd.parseArgv([]).optionAction).toBeUndefined()
      expect(cmd.parseArgv(['--no-color']).optionAction).toBeUndefined()
    })
  })

  describe('built-in options via execute()', () => {
    afterEach(() => {
      vi.restoreAllMocks()
    })

    it('should print the debug information for --debug', async () => {
      const debugSpy = vi.spyOn(console, 'debug').mockImplementation(() => {})
      const cmd = new Command('test')
      const parsed = cmd.parseArgv(['-D'])
      await parsed.execute()
      expect(debugSpy).toHaveBeenCalledTimes(2)
    })

    it('should print the help for --help', async () => {
      const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
      const cmd = new Command('test')
      const parsed = cmd.parseArgv(['-h'])
      await parsed.execute()
      expect(logSpy).toHaveBeenCalled()
      expect(process.exitCode).toBeUndefined()
    })

    it('should print the version for --version', async () => {
      const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
      const cmd = new Command('test').setVersion('2.5.0')
      const parsed = cmd.parseArgv(['-V'])
      await parsed.execute()
      expect(logSpy).toHaveBeenCalledWith('2.5.0')
      expect(process.exitCode).toBeUndefined()
    })

    it('should print errors and exit when validation fails', async () => {
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
      const cmd = new Command('test').addArgument('<required>')
      const parsed = cmd.parseArgv([])
      expect(parsed.errors).toBeDefined()
      await parsed.execute()
      expect(errorSpy).toHaveBeenCalled()
      expect(process.exitCode).toBe(1)
    })
  })
})
