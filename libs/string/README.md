# @bemoje/string

String utilities for lines, starts and ends, camel case words and chunked text.

[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)](https://www.typescriptlang.org/) [![Module](https://img.shields.io/badge/Module-ESM-yellow)](https://nodejs.org/api/esm.html)

## Exports

<!-- EXPORTS_START generated, overwritten -->

- [**endsWithHighSurrogate**](./src/endsWithHighSurrogate.ts): Whether the text ends in the first half of a surrogate pair, as a chunk that was cut inside a character does: hold that half back until the next chunk.
- [**ensureEndsWith**](./src/ensureEndsWith.ts): The text as it is when it ends with `suffix`, otherwise with `suffix` appended to it.
- [**ensureStartsWith**](./src/ensureStartsWith.ts): The text as it is when it starts with `prefix`, otherwise with `prefix` put in front of it.
- [**limitEmptyLines**](./src/limitEmptyLines.ts): The text with at most `max` empty lines in a row. A line of only whitespace is empty.
- [**prefixLines**](./src/prefixLines.ts): The text with `prefix` in front of each line.
- [**removeEmptyLines**](./src/removeEmptyLines.ts): The text without its empty lines. A line of only whitespace is empty.
- [**removeFirstAndLastLine**](./src/removeFirstAndLastLine.ts): The text without its first and last line.
- [**splitCamelCase**](./src/splitCamelCase.ts): The words of a camel case text. A word starts at an upper case letter that does not follow another, and everything else stays in the word before it.
- [**trimLines**](./src/trimLines.ts): Each line of the text trimmed.
- [**trimLinesEnd**](./src/trimLinesEnd.ts): The text without the whitespace at the end of each line.
- [**trimLinesStart**](./src/trimLinesStart.ts): The text without the whitespace at the start of each line.
- [**unwrapText**](./src/unwrapText.ts): The text without `left` and `right` around it, or as it is when it does not have both.

<!-- EXPORTS_END -->

## Usage

### Lines

A line ends in `\n` or `\r\n`, and the result has `\n`. Text that ends in a newline ends in an empty line, as with `split`.

````ts
import { limitEmptyLines, prefixLines, removeEmptyLines, removeFirstAndLastLine } from '@bemoje/string'
import { trimLines, trimLinesEnd, trimLinesStart } from '@bemoje/string'

trimLines('  a  \r\n  b  ') // 'a\nb'
trimLinesStart('  a  ') // 'a  '
trimLinesEnd('  a  ') // '  a'
prefixLines('a\nb', '> ') // '> a\n> b'
removeEmptyLines('a\n \nb') // 'a\nb'
limitEmptyLines('a\n\n\n\nb', 1) // 'a\n\nb'
removeFirstAndLastLine('```\ncode\n```') // 'code'
````

### Start and end

```ts
import { ensureEndsWith, ensureStartsWith, unwrapText } from '@bemoje/string'

ensureStartsWith('json', '.') // '.json'
ensureEndsWith('52', ' kg') // '52 kg'
unwrapText('[value]', '[', ']') // 'value'
unwrapText('list[0]', '[', ']') // 'list[0]', as it does not have both
unwrapText('"hello"', '"') // 'hello'
```

### Words

```ts
import { splitCamelCase } from '@bemoje/string'

splitCamelCase('someCamel10Case') // ['some', 'Camel10', 'Case']
```

### Chunks

```ts
import { endsWithHighSurrogate } from '@bemoje/string'

// cut inside the emoji: hold the last half back until the next chunk
endsWithHighSurrogate('a😀'.slice(0, 2)) // true
```

## Written in the language

| What you want                        | What to write                                                                                            |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------- |
| Sort the characters                  | `[...text].sort().join('')`, with a comparator `sort.iterable(text, compare).join('')` of `@bemoje/iter` |
| Each character once                  | `[...new Set(text)].join('')`                                                                            |
| The set of characters                | `new Set(text)`                                                                                          |
| Count one character                  | `text.split(char).length - 1`                                                                            |
| Count every character                | `countValues(text)` of `@bemoje/iter`                                                                    |
| The code points                      | `Array.from(text, (c) => c.codePointAt(0)!)`                                                             |
| The number of lines                  | `text.split('\n').length`                                                                                |
| Wrap in two strings                  | `left + text + right`, or a template literal such as `` `[${text}]` ``                                   |
| Quote, to be read back               | `JSON.stringify(text)`                                                                                   |
| Repeat                               | `text.repeat(count)`                                                                                     |
| Replace every occurrence             | `text.replaceAll(part, replacement)`                                                                     |
| Remove line ends                     | `text.replaceAll(/\r?\n/g, '')`, or `' '` in place of each                                               |
| One space for each run of whitespace | `text.replaceAll(/\s+/g, ' ')`                                                                           |
| Split and trim                       | `text.split(',').map((part) => part.trim())`                                                             |
| Is it several lines                  | `text.includes('\n')`                                                                                    |
| Is it lower or upper case            | `text === text.toLowerCase()`, `text === text.toUpperCase()`                                             |
| Read a boolean                       | `text.trim().toLowerCase() === 'true'`                                                                   |
| `getName` from `name`                | `'get' + upperFirst(name)`, with `upperFirst` of es-toolkit                                              |
| The decimals of a number             | `countDecimals(number)` of `@bemoje/number`                                                              |

By code point, as these go, sorting or keeping each character once breaks a letter with a combining accent, a flag and a joined emoji. For those, take the characters as they are read: `Array.from(new Intl.Segmenter().segment(text), (s) => s.segment)`.
