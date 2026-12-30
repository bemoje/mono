import * as vitest from 'vitest'
import { RuleTester } from '@typescript-eslint/rule-tester'
import { noBareRethrow } from '../src/noBareRethrow'

RuleTester.afterAll = vitest.afterAll
RuleTester.it = vitest.it
RuleTester.itOnly = vitest.it.only
RuleTester.describe = vitest.describe

const ruleTester = new RuleTester()
const error = (name: string) => {
  return { messageId: 'bare-rethrow', data: { name } } as const
}

ruleTester.run('no-bare-rethrow', noBareRethrow, {
  valid: [
    { name: 'a caught value thrown as an Error', code: `try {} catch (error) { throw toError(error) }` },
    {
      name: 'a new Error with the caught value as its cause',
      code: `try {} catch (e) { throw new Error('x', { cause: e }) }`,
    },
    {
      name: "an inner function's own parameter of the same name",
      code: `try {} catch (error) { list.forEach((error) => { throw error }) }`,
    },
    { name: 'a parameter of a function passed to .then', code: `p.then((error) => { throw error })` },
    { name: 'the second parameter of a .catch callback', code: `p.catch((error, more) => { throw more })` },
    {
      name: 'a function passed to .catch, not as its first argument',
      code: `p.catch(a, (error) => { throw error })`,
    },
    { name: 'a function passed to a call of no method', code: `handle((error) => { throw error })` },
    { name: 'a function that is passed to no call', code: `const f = (error) => { throw error }` },
    {
      name: 'a function passed to a method of a computed name that is not catch',
      code: [`p[name]((error) => { throw error })`, `p[0]((error) => { throw error })`].join('\n'),
    },
    { name: 'a part of a destructured caught value', code: `try {} catch ({ cause }) { throw cause }` },
    {
      name: 'an alias of the caught value, which is not followed',
      code: `try {} catch (error) { const x = error; throw x }`,
    },
    { name: 'a name with no declaration', code: `throw error` },
    { name: 'a variable that is no parameter', code: `let error; try {} catch {} throw error` },
    { name: 'a catch clause with no parameter', code: `let e; try {} catch { throw e }` },
    {
      name: 'a caught value written to before it is thrown',
      code: [`try {} catch (e) { e = toError(e); throw e }`, `p.catch((e) => { e = wrap(e); throw e })`].join(
        '\n'
      ),
    },
    {
      name: 'a handler declared elsewhere, which is not followed',
      code: `function handler(e) { throw e }\np.catch(handler)\np.then(ok, handler)`,
    },
    { name: 'a function passed to .then as its third argument', code: `p.then(a, b, (e) => { throw e })` },
  ],

  invalid: [
    { name: "a catch clause's parameter", code: `try {} catch (error) { throw error }`, errors: [error('error')] },
    { name: 'a parameter of any name', code: `try {} catch (ex) { throw ex }`, errors: [error('ex')] },
    {
      name: 'in a nested block of the catch',
      code: `try {} catch (err) { if (x) { throw err } }`,
      errors: [error('err')],
    },
    {
      name: 'in an inner function, where it is still the caught value',
      code: `try {} catch (error) { list.forEach(() => { throw error }) }`,
      errors: [error('error')],
    },
    {
      name: 'through a type assertion, a non-null assertion or satisfies',
      code: [
        `try {} catch (a) { throw a as Error }`,
        `try {} catch (b) { throw <Error>b }`,
        `try {} catch (c) { throw c! }`,
        `try {} catch (d) { throw (d satisfies unknown) as Error }`,
      ].join('\n'),
      errors: [error('a'), error('b'), error('c'), error('d')],
    },
    {
      name: 'the parameter of an arrow function passed to .catch',
      code: `p.catch((error) => { throw error })`,
      errors: [error('error')],
    },
    {
      name: 'the parameter of a function expression passed to .catch',
      code: `p.catch(function (failure) { throw failure })`,
      errors: [error('failure')],
    },
    {
      name: '.catch called through optional chaining or by a computed name',
      code: [`p?.catch((e) => { throw e })`, `p['catch']((e) => { throw e })`].join('\n'),
      errors: [error('e'), error('e')],
    },
    {
      name: 'the parameter of a rejection handler passed to .then',
      code: `p.then(ok, (e) => { throw e })`,
      errors: [error('e')],
    },
    {
      name: 'a branch of ?:, ?? or ||',
      code: [
        `try {} catch (a) { throw a ?? x }`,
        `try {} catch (b) { throw c ? x : b }`,
        `try {} catch (d) { throw x || (d as Error) }`,
      ].join('\n'),
      errors: [error('a'), error('b'), error('d')],
    },
    { name: 'a parameter typed unknown', code: `try {} catch (e: unknown) { throw e }`, errors: [error('e')] },
    { name: 'in parentheses', code: `try {} catch (e) { throw (e) }`, errors: [error('e')] },
    {
      name: 'a method named catch of an object that is no promise',
      code: `class Job { run() { this.catch((e) => { throw e }) } }`,
      errors: [error('e')],
    },
  ],
})
