import { createIsNamedByPath } from '../../../src/repo/exports/createIsNamedByPath'
import { createTestWorkspace } from '../../helpers/createTestWorkspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

describe(createIsNamedByPath.name, () => {
  const isNamedBy = (packageJson: object, { path = 'apps/app', text = '' } = {}) => {
    const workspace = createTestWorkspace('@x/named', path, packageJson)
    const isNamedByPath = createIsNamedByPath(text, () => {
      return workspace
    })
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
      browser: 'src/browser.ts',
    })
    const named = ['data.json', 'src/tool.ts', 'src/main.cjs', 'src/module.ts', 'src/types.d.ts', 'src/browser.ts']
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

  it('should take a path only whole, and not from a field that names no file', () => {
    const isNamed = isNamedBy({ keywords: ['word.json'], scripts: { a: 'node other/src/a.tsx' } })
    expect(isNamed('word.json')).toBe(false)
    expect(isNamed('src/a.ts')).toBe(false)
    expect(isNamed('src/a.tsx')).toBe(false)
  })

  it('should take a path from the repo root or with ./ that the text names', () => {
    const isNamed = isNamedBy({}, { text: 'node apps/app/src/a.ts ./src/b.ts' })
    expect(isNamed('src/a.ts')).toBe(true)
    expect(isNamed('src/b.ts')).toBe(true)
    expect(isNamed('src/c.ts')).toBe(false)
  })
})
