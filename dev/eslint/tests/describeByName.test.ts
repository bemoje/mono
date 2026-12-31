import * as vitest from 'vitest'
import { Declared } from './helpers/describable'
import { Renamed } from './helpers/describable'
import { RuleTester } from '@typescript-eslint/rule-tester'
import { arrow } from './helpers/describable'
import byDefault from './helpers/describable'
import { declared } from './helpers/describable'
import { describeByName } from '../src/describeByName'
import { made } from './helpers/describable'
import { named } from './helpers/describable'
import path from 'node:path'

// The first case builds the TypeScript program of the workspace, which takes longer than a test may while every test of
// the repo runs
vitest.vi.setConfig({ testTimeout: 30_000 })

RuleTester.afterAll = vitest.afterAll
RuleTester.it = vitest.it
RuleTester.itOnly = vitest.it.only
RuleTester.describe = vitest.describe

const ruleTester = new RuleTester({
  languageOptions: {
    parserOptions: { project: './tsconfig.json', tsconfigRootDir: path.dirname(import.meta.dirname) },
  },
})

// The code is linted as this file, so that its imports lead where these do
const filename = 'tests/describeByName.test.ts'

const string = (local: string, title: string) => {
  return { messageId: 'string', data: { local, title } } as const
}

const imported = (names: string, rest: string) => {
  return `import { ${names} } from './helpers/describable'\n${rest}`
}

ruleTester.run('describe-by-name', describeByName, {
  valid: [
    { name: 'by name', filename, code: imported('declared', `describe(declared.name, () => {})`) },
    { name: 'the function itself', filename, code: imported('declared', `describe(declared, () => {})`) },
    { name: 'another title', filename, code: imported('declared', `describe('declared calls', () => {})`) },
    {
      name: `made by a call, which may have another name, as ${made.name}`,
      filename,
      code: imported('made', `describe('made', () => {})`),
    },
    {
      name: `a class with a name of its own, ${Renamed.name}`,
      filename,
      code: imported('Renamed', `describe('Renamed', () => {})`),
    },
    {
      name: 'a function expression by the name of the const',
      filename,
      code: imported('named', `describe('named', () => {})`),
    },
    {
      name: 'a type',
      filename,
      code: `import type { Declared } from './helpers/describable'\ndescribe('Declared', () => {})`,
    },
    { name: 'not imported', filename, code: `function declared() {}\ndescribe('declared', () => {})` },
    { name: 'no suite', filename, code: imported('declared', `it('declared', () => {})`) },
    { name: 'a title with values', filename, code: imported('declared', 'describe(`declared ${1}`, () => {})') },
    { name: 'imported from no file', filename, code: `import { gone } from './gone'\ndescribe('gone', () => {})` },
  ],

  invalid: [
    {
      name: 'a function, a class and a const',
      filename,
      code: imported(
        'declared, Declared, arrow',
        `describe('${declared.name}', () => {})\ndescribe("${Declared.name}", () => {})\ndescribe(\`${arrow.name}\`, () => {})`
      ),
      errors: [
        { ...string('declared', 'declared'), line: 2, column: 10 },
        string('Declared', 'Declared'),
        string('arrow', 'arrow'),
      ],
      output: imported(
        'declared, Declared, arrow',
        `describe(declared.name, () => {})\ndescribe(Declared.name, () => {})\ndescribe(arrow.name, () => {})`
      ),
    },
    {
      name: 'the name the function has, whatever the file calls it',
      filename,
      code: imported(
        'declared as other, named as alias',
        `describe('declared', f)\ndescribe.skip('${named.name}', f)`
      ),
      errors: [string('other', 'declared'), string('alias', 'inner')],
      output: imported(
        'declared as other, named as alias',
        `describe(other.name, f)\ndescribe.skip(alias.name, f)`
      ),
    },
    {
      name: 'a default import, and a suite that runs on a condition',
      filename,
      code: `import other from './helpers/describable'\ndescribe.skipIf(x)('${byDefault.name}', f)`,
      errors: [string('other', 'byDefault')],
      output: `import other from './helpers/describable'\ndescribe.skipIf(x)(other.name, f)`,
    },
  ],
})
