import * as vitest from 'vitest'
import { RuleTester } from '@typescript-eslint/rule-tester'
import { noTestWithoutAssertion } from '../src/noTestWithoutAssertion'

RuleTester.afterAll = vitest.afterAll
RuleTester.it = vitest.it
RuleTester.itOnly = vitest.it.only
RuleTester.describe = vitest.describe

const ruleTester = new RuleTester()

const none = (title: string) => {
  return { messageId: 'none', data: { title } } as const
}

ruleTester.run('no-test-without-assertion', noTestWithoutAssertion, {
  valid: [
    { name: 'expect', code: `it('a', () => { expect(1).toBe(1) })` },
    {
      name: 'assert, and a call on it',
      code: `it('a', () => { assert(x) })\ntest('b', () => { assert.equal(1, 1) })`,
    },
    { name: 'a name that goes on', code: `it('a', () => { expectTypeOf(x).toBeString() })` },
    { name: 'as a member', code: `it('a', (context) => { context.expect(1).toBe(1) })` },
    { name: 'a call on it', code: `it('a', () => { expect.soft(1).toBe(1) })` },
    { name: 'in a callback', code: `it('a', () => { list.forEach((x) => { expect(x).toBe(1) }) })` },
    {
      name: 'in a function of the file',
      code: `it('a', () => { check() })\nfunction check() { expect(1).toBe(1) }`,
    },
    {
      name: 'in one that it calls, two functions down, and in one kept in a const',
      code: `const inner = () => { expect(1).toBe(1) }\nfunction outer() { inner() }\nit('a', () => { outer() })`,
    },
    {
      name: 'in a function passed on, and one that is the test',
      code: `function check() { expect(1).toBe(1) }\nit('a', () => { list.forEach(check) })\nit('b', check)`,
    },
    {
      name: 'a name of the option',
      code: `it('a', async () => { await vi.waitFor(ready) })`,
      options: [{ assertions: ['waitFor'] }],
    },
    { name: 'a todo', code: `it.todo('a')` },
    { name: 'a test of another file, which is not seen', code: `import { check } from './check'\nit('a', check)` },
    { name: 'no test', code: `describe('a', () => {})\nbeforeEach(() => {})\nre.test('a', () => {})` },
    { name: 'the options of a test', code: `it('a', { timeout: 1 }, () => { expect(1).toBe(1) })` },
  ],

  invalid: [
    {
      name: 'calls and no assertion',
      code: `it('a', () => { run() })`,
      errors: [{ ...none(`'a'`), line: 1, column: 4 }],
    },
    {
      name: 'every way a test is written',
      code: `it.only('a', f => {})\nit.skip('b', function () {})\nit.skipIf(x)('c', () => {})\nit.each([1])('d', (a) => {})`,
      errors: [none(`'a'`), none(`'b'`), none(`'c'`), none(`'d'`)],
    },
    {
      name: 'a function of the file that asserts nothing',
      code: `function check() { check() }\nit('a', () => { check() })\ntest('b', check)`,
      errors: [none(`'a'`), none(`'b'`)],
    },
    {
      name: 'an assertion outside of the test',
      code: `describe('a', () => { it('b', () => {})\nexpect(1).toBe(1) })`,
      errors: [none(`'b'`)],
    },
    {
      name: 'a name that only begins as one of an object',
      code: `it('a', () => { expected.push(1) })`,
      errors: [none(`'a'`)],
    },
    {
      name: 'a name that is not of the option',
      code: `it('a', () => { expect(1).toBe(1)\n })\nit('b', () => { waitForIt() })`,
      options: [{ assertions: ['waitFor'] }],
      errors: [none(`'a'`), none(`'b'`)],
    },
  ],
})
