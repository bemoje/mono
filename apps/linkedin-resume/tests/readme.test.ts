import { afterAll } from 'vitest'
import { beforeAll } from 'vitest'
import { Command } from 'commander'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { UserConfigSchema } from '../src/userConfigFile'
import { vi } from 'vitest'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

const APP_PATH = await vi.hoisted(async () => {
  const { mkdtempSync } = await import('node:fs')
  const { tmpdir } = await import('node:os')
  return mkdtempSync(`${tmpdir()}/linkedin-resume-`)
})

vi.mock('../src/constants', () => {
  return { CONFIG_PATH: `${APP_PATH}/config.json`, DIST_PATH: APP_PATH, SCRAPE_PATH: APP_PATH }
})

const README = (await fs.readFile(new URL('../README.md', import.meta.url), 'utf8')).replaceAll('\r\n', '\n')

/** The code blocks of the README that are of a language, or of none. */
function codeBlocks(language: string): string[] {
  return [...README.matchAll(/^```(\w*)\n(.*?)^```$/gms)]
    .filter((block) => {
      return block[1] === language
    })
    .map((block) => {
      return block[2]
    })
}

/** The program as `main.ts` declares it, not run. */
let cli: Command

beforeAll(async () => {
  const parse = vi.spyOn(Command.prototype, 'parseAsync').mockResolvedValue(new Command())
  await import('../src/main')
  cli = parse.mock.contexts[0] as Command
  // not the width of the terminal the test runs in
  cli.configureOutput({
    getOutHelpWidth: () => {
      return 80
    },
  })
})
afterAll(async () => {
  vi.restoreAllMocks()
  await removeWhenFree(APP_PATH)
})

describe('README.md', () => {
  it('should show the usage that the program prints', () => {
    expect(codeBlocks('')).toContain(cli.helpInformation())
  })

  it('should run the program only with options and commands it has', () => {
    const examples = codeBlocks('sh')
      .join('\n')
      .match(/^linkedin-resume\b.*$/gm)!
    const commands = cli.commands.map((command) => {
      return command.name()
    })
    const strayArguments = examples.flatMap((example) => {
      const { operands } = cli.parseOptions(example.split(' ').slice(1))
      return operands.filter((operand) => {
        return !commands.includes(operand)
      })
    })
    expect(strayArguments).toStrictEqual([])
  })

  it('should show a config that is read, with keys the config has', () => {
    const example = JSON.parse(codeBlocks('json')[0])
    const keys = Object.keys(UserConfigSchema.properties)
    const unknownKeys = Object.keys(example).filter((key) => {
      return !keys.includes(key)
    })
    expect(unknownKeys).toStrictEqual([])
  })
})
