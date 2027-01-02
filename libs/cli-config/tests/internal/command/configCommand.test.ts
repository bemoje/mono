import { Command } from '@bemoje/cli/Command'
import { ConfigFile } from '@bemoje/config/ConfigFile'
import { Type } from '@sinclair/typebox'
import { afterAll } from 'vitest'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { configCommand } from '../../../src/internal/command/configCommand'
import { confirm } from '@clack/prompts'
import { createConfigFile } from '@bemoje/config/createConfigFile'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import nodeFs from 'node:fs'
import { getTempDataPath } from '@bemoje/os/getTempDataPath'
import { it } from 'vitest'
import { randomUUID } from 'node:crypto'
import { runProgram } from '@bemoje/run/runProgram'
import { stripVTControlCharacters } from 'node:util'
import upath from 'upath'
import { vi } from 'vitest'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

vi.mock('@bemoje/run/runProgram', () => {
  return {
    runProgram: vi.fn(async () => {
      return undefined
    }),
  }
})
vi.mock('@bemoje/os/defaultOpenInEditorCommand', () => {
  return {
    defaultOpenInEditorCommand: () => {
      return 'code -w'
    },
  }
})
// a test sets the answer. A symbol stands for a prompt that the user cancelled
vi.mock('@clack/prompts', () => {
  return {
    confirm: vi.fn(),
    isCancel: (answer: unknown) => {
      return typeof answer === 'symbol'
    },
  }
})

const Schema = Type.Object({ name: Type.String({ default: 'x' }) })
// checkouts run their tests at the same time, so each run has its own directory
const testDir = getTempDataPath(`cli-config-${randomUUID()}`)
let n = 0

/**
 * A config file with a history that no other test uses, and the command `config` for it. `run` returns what the command
 * logged, without colors.
 */
function create(schema: typeof Schema = Schema) {
  const dirpath = upath.join(testDir, String(++n))
  const filepath = upath.join(dirpath, 'config.json')
  const historyDirpath = upath.join(dirpath, 'history')
  const configFile = createConfigFile(schema, filepath, { history: { dirpath: historyDirpath } })
  const ids = () => {
    return configFile.history!.entries().map((entry) => {
      return entry.id
    })
  }
  const logged: string[] = []
  const log = (line: unknown) => {
    return void logged.push(stripVTControlCharacters(String(line)))
  }
  const logger = { log, info: log, warn: log, error: log, debug: log }
  const command = commandOf(configFile, { filepath, historyDirpath }).setLogger(logger)
  return {
    configFile,
    filepath,
    historyDirpath,
    ids,
    command,
    async run(...argv: string[]) {
      logged.length = 0
      await command.parseArgv(argv).execute()
      return logged.join('\n')
    },
  }
}

function commandOf(
  configFile: ConfigFile<unknown>,
  {
    defaults,
    ...paths
  }: { filepath: string; historyDirpath: string; defaults?: () => Record<string, Record<string, never>> }
) {
  const file = () => {
    return configFile
  }
  const mistakeLines = () => {
    return []
  }
  return configCommand({ ...paths, file, history: configFile.history!, mistakeLines, defaults })
}

describe(configCommand.name, () => {
  const isTTY = process.stdin.isTTY

  beforeEach(() => {
    vi.mocked(runProgram).mockClear()
    vi.mocked(confirm).mockReset()
  })

  afterEach(() => {
    process.stdin.isTTY = isTTY
  })

  afterAll(() => {
    return removeWhenFree(testDir)
  })

  it('should have the command defaults only with them to print', async () => {
    const { configFile, filepath, historyDirpath } = create()
    const logger = { log: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() }
    const defaults = () => {
      return { app: {} }
    }
    const command = commandOf(configFile, { filepath, historyDirpath, defaults }).setLogger(logger)
    await command.parseArgv(['d']).execute()
    expect(logger.log).toHaveBeenCalledExactlyOnceWith('{\n  "app": {}\n}')
    const without = commandOf(configFile, { filepath, historyDirpath })
    expect(Object.keys(without.commands)).toEqual(['edit', 'path', 'check', 'history', 'restore', 'reset'])
  })

  it('should print the path of the config file', async () => {
    const { run, filepath } = create()
    expect(await run('path')).toBe(filepath)
    expect(await run('p')).toBe(filepath)
  })

  describe('edit', () => {
    it('should open the config in the editor, with the defaults written in', async () => {
      const { run, filepath } = create()
      expect(await run('edit')).toBe('')
      expect(fs.readJsonSync(filepath).name).toBe('x')
      expect(runProgram).toHaveBeenCalledWith('code', ['-w', filepath], { stdio: 'inherit' })
    })

    it('should say why a config is not valid, and open it', async () => {
      const { run, filepath } = create()
      fs.outputJsonSync(filepath, { name: 1 })
      expect(await run('edit')).toContain('Invalid config')
      expect(runProgram).toHaveBeenCalledOnce()
    })

    it('should throw what is no failure of the config, and open nothing', async () => {
      const { run, configFile } = create()
      vi.spyOn(configFile, 'load').mockImplementation(() => {
        throw new TypeError('broken')
      })
      await expect(run('edit')).rejects.toThrow('broken')
      expect(runProgram).not.toHaveBeenCalled()
    })
  })

  describe('history', () => {
    it('should print where the copies are, the newest first, and which is the current config', async () => {
      const { run, configFile, historyDirpath, ids } = create()
      configFile.load()
      configFile.update((config) => {
        return { ...config, name: 'y' }
      })
      const [newest, older] = ids()
      expect(await run('history')).toBe(
        [
          'Each config that differs from the one before is kept here as a plain copy, named by when it was taken.',
          'Open them to choose one, then: config restore <file>',
          '',
          historyDirpath,
          `  ${newest}  the current config`,
          `  ${older}`,
        ].join('\n')
      )
    })

    it('should name the command that restores as it is written in the CLI it is added to', async () => {
      const { configFile, filepath, historyDirpath } = create()
      const logged: string[] = []
      const cli = new Command('app')
        .setLogger({
          ...console,
          log: (line: string) => {
            return void logged.push(line)
          },
        })
        .addCommand('config', commandOf(configFile, { filepath, historyDirpath }))
      await cli.parseArgv(['config', 'history']).execute()
      expect(logged.join('\n')).toContain('then: app config restore <file>')
    })

    it('should mark the newest copy that has what the config holds, also when it cannot be loaded', async () => {
      const { run, configFile, filepath, historyDirpath, ids } = create()
      configFile.load()
      fs.writeFileSync(filepath, '{')
      for (const name of ['2000-01-01_00-00-00.json', '2000-01-02_00-00-00.json']) {
        fs.writeFileSync(upath.join(historyDirpath, name), '{')
      }
      expect((await run('history')).split('\n').slice(-3)).toEqual([
        `  ${ids()[0]}`,
        '  2000-01-02_00-00-00.json  the current config',
        '  2000-01-01_00-00-00.json',
      ])
    })

    it('should mark no copy as the current config when the config is not valid', async () => {
      const { run, configFile, filepath } = create()
      configFile.load()
      fs.writeFileSync(filepath, '{')
      expect(await run('history')).not.toContain('the current config')
    })

    it('should print the newest copies, and how many older there are', async () => {
      const { run, configFile } = create()
      for (let i = 0; i < 17; i++) {
        configFile.update((config) => {
          return { ...config, name: `n${i}` }
        })
      }
      const copies = configFile.history!.entries().length
      const printed = await run('history')
      expect(
        printed.split('\n').filter((line) => {
          return /^ {2}\d{4}-/.test(line)
        })
      ).toHaveLength(15)
      expect(printed).toContain(`  and ${copies - 15} older`)
    })

    it('should print no copy for a config that cannot be written', async () => {
      const { run, filepath } = create(Type.Object({ name: Type.String() }) as never)
      expect(await run('history')).not.toContain('  20')
      expect(fs.existsSync(filepath)).toBe(false)
    })
  })

  describe('restore', () => {
    it('should replace the config with a file or a copy of the history, with -y', async () => {
      const { run, configFile, filepath, ids } = create()
      configFile.load()
      configFile.update((config) => {
        return { ...config, name: 'y' }
      })
      const first = ids().at(-1)!
      expect(await run('restore', first, '-y')).toBe(`The config is replaced with the copy ${first}`)
      expect(configFile.load().name).toBe('x')
      const other = upath.join(upath.dirname(filepath), 'other.json')
      fs.writeJsonSync(other, { name: 'z' })
      expect(await run('restore', other, '--yes')).toBe(`The config is replaced with ${other}`)
      expect(configFile.load().name).toBe('z')
    })

    it('should take a file of the path before a copy of that name', async () => {
      const { run, configFile, ids } = create()
      configFile.load()
      const [id] = ids()
      const cwd = upath.join(testDir, 'cwd')
      fs.outputJsonSync(upath.join(cwd, id), { name: 'of the file' })
      // a test cannot change the working directory, so this makes it look
      // changed
      const exists = nodeFs.existsSync
      vi.spyOn(process, 'cwd').mockReturnValue(cwd)
      vi.spyOn(nodeFs, 'existsSync').mockImplementation((path) => {
        return exists(path === id ? upath.join(cwd, id) : path)
      })
      expect(await run('restore', id, '-y')).toBe(`The config is replaced with ${upath.join(cwd, id)}`)
      expect(configFile.load().name).toBe('of the file')
      vi.restoreAllMocks()
    })

    it('should read an entry of a history of the app itself by its id, which is no path', async () => {
      const { configFile, filepath, historyDirpath } = create()
      class Entry {
        readonly date = new Date()
        private readonly text = '{"name":"kept"}'

        constructor(readonly id: string) {}

        read() {
          return this.text
        }
      }
      const entries = () => {
        return [new Entry('../no-file.json')]
      }
      const ownHistory = new ConfigFile({ ...configFile, history: { add: vi.fn(), entries } })
      const logger = { log: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() }
      const command = commandOf(ownHistory, { filepath, historyDirpath }).setLogger(logger)
      await command.parseArgv(['restore', '../no-file.json', '-y']).execute()
      expect(fs.readJsonSync(filepath).name).toBe('kept')
    })

    it.each(['nope.json', '', 'notes.json', '../config.json', './../config.json'])(
      'should refuse %j, which is no file and no copy of the history',
      async (file) => {
        const { run, configFile, historyDirpath } = create()
        configFile.load()
        fs.outputFileSync(upath.join(historyDirpath, 'notes.json'), '{"name":"y"}')
        await expect(run('restore', file, '-y')).rejects.toThrow('There is no file')
        expect(configFile.load().name).toBe('x')
      }
    )

    it.each([
      ['{"name":1}', 'Invalid config'],
      ['{', 'is not JSON at line 1, column 2'],
    ])('should say which file cannot be restored, and change nothing, for %j', async (text, problem) => {
      const { run, configFile, filepath } = create()
      configFile.load()
      const other = upath.join(upath.dirname(filepath), 'other.json')
      fs.writeFileSync(other, text)
      const failure = run('restore', other, '-y')
      await expect(failure).rejects.toThrow(`${other} cannot be restored: `)
      await expect(failure).rejects.toThrow(problem)
      expect(configFile.load().name).toBe('x')
    })

    it('should ask first, and replace the config only when the answer is yes', async () => {
      const { run, configFile, filepath } = create()
      const other = upath.join(upath.dirname(filepath), 'other.json')
      fs.outputJsonSync(other, { name: 'z' })
      process.stdin.isTTY = true
      vi.mocked(confirm).mockResolvedValueOnce(false)
      expect(await run('restore', other)).toBe('')
      expect(configFile.load().name).toBe('x')
      vi.mocked(confirm).mockResolvedValueOnce(Symbol('cancel') as never)
      expect(await run('restore', other)).toBe('')
      expect(configFile.load().name).toBe('x')
      vi.mocked(confirm).mockResolvedValueOnce(true)
      expect(await run('restore', other)).toContain('The config is replaced')
      expect(configFile.load().name).toBe('z')
      expect(vi.mocked(confirm).mock.calls[0][0].message).toContain(`Replace the config with ${other}?`)
    })

    it('should not ask without a terminal', async () => {
      const { run, filepath } = create()
      fs.outputJsonSync(filepath, { name: 'y' })
      process.stdin.isTTY = false
      await expect(run('restore', filepath)).rejects.toThrow('type -y')
      expect(confirm).not.toHaveBeenCalled()
    })
  })

  describe('reset', () => {
    it('should replace the config with the defaults, with -y or when the answer is yes', async () => {
      const { run, configFile } = create()
      configFile.update((config) => {
        return { ...config, name: 'y' }
      })
      process.stdin.isTTY = true
      vi.mocked(confirm).mockResolvedValueOnce(false)
      expect(await run('reset')).toBe('')
      expect(configFile.load().name).toBe('y')
      expect(await run('reset', '-y')).toBe('The config is reset to the defaults.')
      expect(configFile.load().name).toBe('x')
    })
  })
})
