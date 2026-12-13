# Comments (C1-C6)

The code says what it does. A comment says why, or what cannot be read from the code. Before a comment that explains what the code does: a better name or a function (N1, G30).

## C1: No history, author or date

Who, when and for which ticket is in git. A comment is about the code as it is.

## C2: No comment that is out of date

A comment is changed or deleted with the code it is about. One that no longer holds misleads: worse than none.

## C3: No comment that repeats the code

```ts
// Bad
index++ // one more

// Good: why
// First: also a config that is not valid is edited with the schema it has to keep to
this.saveSchema()
```

## C4: Written well, and short

One sentence where one does. The words chosen, no filler.

## C5: No commented-out code

Deleted. Git has it.

## C6: No banners

No line of dashes or slashes to mark a part of a file. A file whose parts need marking is two files.

## Where the repo decides

- TSDoc is minimal: it assumes a reader who knows TypeScript and reads in an IDE. No `@param` or `@returns` for what the types say (README, TSDoc).
- Every value export of a lib has a TSDoc summary: ESLint fails without it (`jsdoc/require-jsdoc`, `jsdoc/require-description`).
- A quarter of what you first would write (CLAUDE.md).
