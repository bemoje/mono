import { DEVKIT_CHECKS } from '../hooks/shellCommand'
import { checkRunAlone } from '../hooks/shellCommand'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import path from 'node:path'

const REPO_ROOT = path.resolve(import.meta.dirname, '../../../..')

const hookSource = fs.readFileSync(path.join(REPO_ROOT, 'apps/work/src/hook.ts'), 'utf8')
const settings: { hooks: Record<string, { hooks: { command: string }[] }[]> } = JSON.parse(
  fs.readFileSync(path.join(REPO_ROOT, '.claude/settings.json'), 'utf8')
)
const commands = Object.values(settings.hooks).flatMap((groups) => {
  return groups.flatMap(({ hooks }) => {
    return hooks.map(({ command }) => {
      return command
    })
  })
})

describe('the wiring of the hooks', () => {
  it('should wire every hook name of hook.ts in .claude/settings.json', () => {
    const names = [...hookSource.matchAll(/^ {2}'([a-z-]+)': async/gm)].map(([, name]) => {
      return name
    })
    expect(names.length).toBeGreaterThan(0)
    for (const name of names) {
      expect(
        commands.some((command) => {
          return command.includes(`apps/work/src/hook.ts ${name}`)
        }),
        name
      ).toBe(true)
    }
  })

  it('should match each check program with the shell filter', () => {
    const filter = commands.find((command) => {
      return command.includes('hook.ts shell-command')
    })!
    const patterns = [...filter.matchAll(/\*([^*|)]+)\*/g)].map(([, word]) => {
      return word
    })
    const checkCommands = [
      ...['eslint', 'tsc', 'vue-tsc', 'prettier', 'knip'].map((program) => {
        return `npx ${program} .`
      }),
      ...[...DEVKIT_CHECKS.keys()].map((check) => {
        return `yarn dk ${check}`
      }),
      'yarn dk vitest prepublish',
      'node --import tsx apps/devkit/src/main.ts eslint',
    ]
    for (const command of checkCommands) {
      expect(checkRunAlone(command), command).toBeDefined()
      expect(
        patterns.some((word) => {
          return command.includes(word)
        }),
        command
      ).toBe(true)
    }
  })
})
