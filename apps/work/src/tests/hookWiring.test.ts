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
})
