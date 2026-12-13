# Tests (T1-T9)

## T1: What can break is tested

Not the plain case only.

```ts
// Bad
it('should divide', () => {
  expect(divide(10, 2)).toBe(5)
})

// Good: also what goes wrong
it('should throw for a divisor of zero', () => {
  expect(() => divide(10, 0)).toThrow(RangeError)
})
```

## T2: Coverage is looked at

`yarn coverage` fails for a file of a lib that is not covered in full. A line that no test can reach is dead code (G9), not a line to exclude.

## T3: Also what is trivial

A test of a default or of a plain getter says what is meant, and fails when that changes.

## T4: A skipped test is a question

`it.skip` and `it.todo` hide what is not decided. Answer it: fix the test or delete it. One that must stay skipped says why in its name.

## T5: The boundaries

Bugs are at the edges: nothing, one, the first, the last, one past the last, what is not valid.

```ts
it('should print the newest copies, and how many older there are', async () => {
  // one more than is shown
})
it('should print no copy for a config that cannot be written', async () => {})
```

## T6: All around a bug

A bug found is a test for it and for what is like it: bugs come together.

## T7: A pattern in what fails

When the tests that fail have something in common, as all that are async or all on one platform, that is where the cause is.

## T8: A pattern in what is not covered

Code that is hard to reach from a test most often does too much (G30): change the code, not the test.

## T9: Fast, and on its own

A slow test is not run. No real network, no real editor, no prompt: a mock at the boundary, and files in a temp directory.

A test passes or fails the same alone, in any order, on Windows and Linux: it makes what it needs and leaves nothing for the next one, with no real clock, home directory or cwd. It passes or fails by an assertion, never by output someone has to read.

## Where the repo decides

- A test file names what it tests by reference: `describe(functionToTest.name, ...)`. An `it('examples')` with node's `assert` is the documentation by example (README, Test Patterns).
- An `it` is one behaviour, with as many `expect` as that takes. Not one `expect` an `it`.
- Run one file with `yarn test <filepath>`: a test that passed and that no change affects is skipped, unless `--force` (CLAUDE.md).
