import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { mergeToolArgs } from './mergeToolArgs'

const ESLINT = ['--cache', '--cache-location', '.cache/eslint', '--cache-strategy', 'content']

describe(mergeToolArgs.name, () => {
  it('should put the defaults before the words given', () => {
    expect(mergeToolArgs(ESLINT, ['libs/a.ts', '--fix'])).toEqual([...ESLINT, 'libs/a.ts', '--fix'])
    expect(mergeToolArgs(ESLINT, [])).toEqual(ESLINT)
  })

  it('should leave out a default, with its value, when the words given name that option themselves', () => {
    const rest = ['--cache', '--cache-strategy', 'content']
    expect(mergeToolArgs(ESLINT, ['--cache-location', '.cache/x', 'a.ts'])).toEqual([
      ...rest,
      '--cache-location',
      '.cache/x',
      'a.ts',
    ])
    expect(mergeToolArgs(ESLINT, ['a.ts', '--cache-location=.cache/x'])).toEqual([
      ...rest,
      'a.ts',
      '--cache-location=.cache/x',
    ])
  })

  it('should take --no-<option> to name the option', () => {
    expect(mergeToolArgs(ESLINT, ['--no-cache'])).toEqual([
      '--cache-location',
      '.cache/eslint',
      '--cache-strategy',
      'content',
      '--no-cache',
    ])
  })

  it('should not take an option to name another that its name starts with', () => {
    expect(mergeToolArgs(['--config', 'knip.jsonc'], ['--no-config-hints', '--config-x'])).toEqual([
      '--config',
      'knip.jsonc',
      '--no-config-hints',
      '--config-x',
    ])
  })

  it('should take the other names of an option to name it', () => {
    const tsc = ['-p', 'tsconfig.json', '--noEmit']
    const aliases = { '-p': ['--project'] }
    expect(mergeToolArgs(tsc, ['-p', 'other.json'], { aliases })).toEqual(['--noEmit', '-p', 'other.json'])
    expect(mergeToolArgs(tsc, ['--project', 'other.json'], { aliases })).toEqual([
      '--noEmit',
      '--project',
      'other.json',
    ])
    expect(mergeToolArgs(tsc, ['--project=other.json'], { aliases })).toEqual(['--noEmit', '--project=other.json'])
  })

  it('should keep a default that may be given more than once', () => {
    const node = ['--env-file-if-exists=.env', '--import', 'tsx']
    expect(mergeToolArgs(node, ['--import', 'other', 'a.ts'], { repeatable: ['--import'] })).toEqual([
      ...node,
      '--import',
      'other',
      'a.ts',
    ])
    expect(mergeToolArgs(node, ['--env-file-if-exists=.env.test', 'a.ts'], { repeatable: ['--import'] })).toEqual([
      '--import',
      'tsx',
      '--env-file-if-exists=.env.test',
      'a.ts',
    ])
  })

  it('should read the words only up to the first that is not an option, when the rest belongs to a script', () => {
    const node = ['--env-file-if-exists=.env']
    expect(mergeToolArgs(node, ['a.ts', '--env-file-if-exists=x'], { optionsEndAtPositional: true })).toEqual([
      ...node,
      'a.ts',
      '--env-file-if-exists=x',
    ])
    expect(mergeToolArgs(node, ['a.ts', '--env-file-if-exists=x'])).toEqual(['a.ts', '--env-file-if-exists=x'])
  })

  it('should read no word after --', () => {
    expect(mergeToolArgs(ESLINT, ['--', '--cache-location', 'x'])).toEqual([
      ...ESLINT,
      '--',
      '--cache-location',
      'x',
    ])
  })
})
