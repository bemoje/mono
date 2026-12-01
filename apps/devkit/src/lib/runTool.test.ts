import { describe } from 'vitest'
import { describeTool } from '../tools'
import { expect } from 'vitest'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { getToolCommandLine } from './runTool'
import { it } from 'vitest'
import { runTool } from './runTool'
import upath from 'upath'

const root = getRepoRootDirpath()

describe(getToolCommandLine.name, () => {
  it('should run the bin file of the tool with node, with the defaults before the words given', () => {
    expect(getToolCommandLine('check-eslint', ['libs/a.ts'], root)).toEqual([
      process.execPath,
      upath.join(root, 'node_modules/eslint/bin/eslint.js'),
      '--cache',
      '--cache-location',
      '.cache/eslint/.eslintcache',
      '--cache-strategy',
      'content',
      'libs/a.ts',
    ])
  })

  it('should leave out a default that the words name, also by another name of it', () => {
    expect(getToolCommandLine('typecheck', ['--project', 'other.json'], root)).toEqual([
      process.execPath,
      upath.join(root, 'node_modules/typescript/bin/tsc'),
      '--noEmit',
      '--project',
      'other.json',
    ])
    expect(getToolCommandLine('fix-eslint', ['--no-cache', 'a.ts'], root).slice(2)).toEqual([
      '--cache-location',
      '.cache/eslint/.eslintcache',
      '--cache-strategy',
      'content',
      '--fix',
      '--no-cache',
      'a.ts',
    ])
  })

  it('should run a TypeScript file with node itself, and leave the words after the file to the file', () => {
    expect(getToolCommandLine('ts', ['scripts/a.ts', '--import', 'x'], root)).toEqual([
      process.execPath,
      '--env-file-if-exists=.env',
      '--import',
      'tsx',
      '--import',
      './scripts/enablePrettyStackTrace.ts',
      'scripts/a.ts',
      '--import',
      'x',
    ])
  })
})

describe(runTool.name, () => {
  it("should give the tool's exit code and, when asked, what it wrote", async () => {
    const { exitCode, stdout } = await runTool('typecheck', ['--version'], { cwd: root })
    expect(exitCode).toBe(0)
    expect(stdout).toMatch(/^Version \d/)
  })
})

describe(describeTool.name, () => {
  it('should name the tool and its defaults', () => {
    expect(describeTool('typecheck')).toBe('Run tsc with: -p tsconfig.json --noEmit')
    expect(describeTool('ts')).toMatch(/^Run node with: --env-file-if-exists=\.env --import tsx/)
  })
})
