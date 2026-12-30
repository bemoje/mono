import { createIsNamedByPath } from '../../../src/repo/exports/createIsNamedByPath'
import { createTestWorkspace } from '../../helpers/createTestWorkspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

describe(createIsNamedByPath.name, () => {
  const isNamedBy = (packageJson: object, { path = 'apps/app', root = {}, scripts = [] as string[] } = {}) => {
    const workspace = createTestWorkspace('@x/named', path, packageJson)
    const isNamedByPath = createIsNamedByPath([workspace], { packageJson: root, scripts })
    return (file: string) => {
      return isNamedByPath(`${path}/${file}`)
    }
  }

  it('should take a file that the build copies into the package of an app, with or without ./', () => {
    const isNamed = isNamedBy({ devkit: { build: { copy: ['schema.json', './data/words.txt'] } } })
    expect(isNamed('schema.json')).toBe(true)
    expect(isNamed('data/words.txt')).toBe(true)
    expect(isNamed('other.json')).toBe(false)
  })

  it('should not take devkit.build.copy of a lib, which its build does not copy', () => {
    const isNamed = isNamedBy({ devkit: { build: { copy: ['schema.json'] } } }, { path: 'libs/a' })
    expect(isNamed('schema.json')).toBe(false)
  })

  it('should take a path without ./ in files, bin and the other fields of the workspace that name files', () => {
    const isNamed = isNamedBy({
      files: ['data.json'],
      bin: { tool: 'src/tool.ts' },
      main: 'src/main.cjs',
      module: 'src/module.ts',
      types: 'src/types.d.ts',
      typings: 'src/typings.d.ts',
      man: ['man/tool.1'],
      browser: { './src/node.ts': './src/browser.ts' },
      exports: { './a': { import: './src/a.ts' } },
      imports: { '#b': './src/b.ts' },
      sideEffects: ['./src/enable.ts'],
    })
    const named = [
      'data.json',
      'src/tool.ts',
      'src/main.cjs',
      'src/module.ts',
      'src/types.d.ts',
      'src/typings.d.ts',
    ]
    named.push('man/tool.1', 'src/node.ts', 'src/browser.ts', 'src/a.ts', 'src/b.ts', 'src/enable.ts')
    for (const file of named) {
      expect(isNamed(file)).toBe(true)
    }
    expect(isNamedBy({ bin: 'src/cli.ts' })('src/cli.ts')).toBe(true)
  })

  it('should take a path that a script of the workspace runs, however it is set off from the command', () => {
    const isNamed = isNamedBy({
      scripts: { a: 'node src/a.ts', b: 'tsx --config=b.json "src/b.ts";node src/c.ts&&echo' },
    })
    for (const file of ['src/a.ts', 'b.json', 'src/b.ts', 'src/c.ts']) {
      expect(isNamed(file)).toBe(true)
    }
  })

  it('should take a path at the start of a line of a script', () => {
    const isNamed = isNamedBy({ scripts: { a: 'echo\nsrc/a.ts\r\nsrc/b.ts' } })
    expect(isNamed('src/a.ts')).toBe(true)
    expect(isNamed('src/b.ts')).toBe(true)
  })

  it('should take a file under a directory that files names, or that a glob of files matches', () => {
    const isNamed = isNamedBy({ files: ['./data/', 'src/*.ts', 'man*'] })
    for (const file of ['data/a.ts', 'data/deep/b.ts', 'src/a.ts', 'manual/c.ts']) {
      expect(isNamed(file)).toBe(true)
    }
    expect(isNamed('src/deep/a.ts')).toBe(false)
    expect(isNamed('database.ts')).toBe(false)
  })

  it('should not take what an entry of files with ! leaves out', () => {
    const isNamed = isNamedBy({ files: ['src', '!src/tests', '!**/*.tmp.ts'] })
    expect(isNamed('src/a.ts')).toBe(true)
    expect(isNamed('src/tests/a.ts')).toBe(false)
    expect(isNamed('src/a.tmp.ts')).toBe(false)
    expect(isNamed('other.ts')).toBe(false)
  })

  it('should take a path into another workspace by ../, and only into that one', () => {
    const app = createTestWorkspace('@x/app', 'apps/app', { scripts: { a: 'node ../other/src/a.ts' } })
    const other = createTestWorkspace('@x/other', 'apps/other', {})
    const isNamed = createIsNamedByPath([app, other], { packageJson: {}, scripts: [] })
    expect(isNamed('apps/other/src/a.ts')).toBe(true)
    expect(isNamed('apps/app/src/a.ts')).toBe(false)
  })

  it('should not take for a file a name of it in another workspace, from the root or in its files', () => {
    const app = createTestWorkspace('@x/app', 'apps/app', {})
    const other = createTestWorkspace('@x/other', 'apps/other', { main: './src/a.ts', files: ['src'] })
    const isNamed = createIsNamedByPath([app, other], {
      packageJson: { scripts: { b: 'node ./src/b.ts' } },
      scripts: ['node ./src/c.ts'],
    })
    for (const file of ['src/a.ts', 'src/b.ts', 'src/c.ts']) {
      expect(isNamed(`apps/app/${file}`)).toBe(false)
    }
  })

  it('should take a path only whole, and not from a field that names no file', () => {
    const isNamed = isNamedBy({ keywords: ['word.json'], scripts: { a: 'node src/a.tsx other/src/b.ts' } })
    expect(isNamed('word.json')).toBe(false)
    expect(isNamed('src/a.ts')).toBe(false)
    expect(isNamed('src/b.ts')).toBe(false)
    expect(isNamed('src/a.tsx')).toBe(true)
  })

  it('should take a path from the repo root that a script or the package.json of the root names', () => {
    const isNamed = isNamedBy(
      { scripts: { a: 'yarn dk x apps/app/src/a.ts' } },
      { root: { scripts: { b: 'node apps/app/src/b.ts' } }, scripts: ['#!/bin/sh\nnode ./apps/app/src/c.ts\n'] }
    )
    for (const file of ['src/a.ts', 'src/b.ts', 'src/c.ts']) {
      expect(isNamed(file)).toBe(true)
    }
    expect(isNamed('src/d.ts')).toBe(false)
  })
})
