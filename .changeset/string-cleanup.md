---
'@bemoje/string': major
---

`strCountChars` is gone. Use `countValues` of `@bemoje/iter`, which counts the values of any iterable: `countValues('hello')` gives the same Map.

The `str` prefix is gone, and no old name is left as an alias.

Renamed:

- `strTrimLines`, `strTrimLinesLeft`, `strTrimLinesRight`: `trimLines`, `trimLinesStart`, `trimLinesEnd`.
- `strPrependLines`: `prefixLines`. `strRemoveEmptyLines`: `removeEmptyLines`. `strRemoveFirstAndLastLine`: `removeFirstAndLastLine`.
- `strEnsureStartsWith`, `strEnsureEndsWith`: `ensureStartsWith`, `ensureEndsWith`.
- `endsWithIncompleteUtfPairSurrogate`: `endsWithHighSurrogate`.
- `strSplitCamelCase`: `splitCamelCase`. It gives the same result on every call, knows letters outside ASCII, splits `'planB2Go'` in three and `'aB'` in two, and leaves `_` with the word before it: `'some_Case'` gives `['some_', 'Case']`.
- `strUnwrap`: `unwrapText(text, left, right = left)`. It takes off both sides or neither, and has no `flags`: there is no option to ignore case.
- `unwrapDoubleQuotes(text)`: `unwrapText(text.trim(), '"')`.
- `strNoConsecutiveEmptyLines(text)`, `strMaxTwoConsecutiveEmptyLines(text)`: `limitEmptyLines(text, 1)`, `limitEmptyLines(text, 2)`. It reads `\r\n` too and writes `\n`, takes a line of whitespace for empty, and counts at the start and the end of the text as anywhere.

Moved:

- `countFloatDecimals`: `countDecimals` of `@bemoje/number`. It takes a number only, and is right for one written with an exponent.

Gone, write instead:

- `strSortChars`: `[...text].sort().join('')`.
- `strRemoveDuplicateChars`: `[...new Set(text)].join('')`.
- `strToCharSet`: `new Set(text)`. `strToSortedCharSet`: `[...new Set(text)].sort().join('')`.
- `strCountCharOccurances`: `text.split(char).length - 1`. It counts an emoji or a longer text too, where `strCountCharOccurances` threw, and does not throw for `''`.
- `strToCharCodes`: `Array.from(text, (c) => c.codePointAt(0)!)`, which gives one number for an emoji, not two.
- `stringLineCount`: `text.split('\n').length`.
- `strWrapBetween`, `strWrapIn`: `left + text + right`.
- `strWrapInAngleBrackets`, `strWrapInBraces`, `strWrapInBrackets`, `strWrapInParenthesis`, `strWrapInSingleQuotes`, `strWrapInDoubleQuotes`: a template literal, such as `` `<${text}>` ``.
- `strRepeat`: `text.repeat(count)`. It cuts a count that is not whole, where `strRepeat` threw.
- `strReplaceAll`: `text.replaceAll(part, replacement)`. For an empty part it puts the replacement around every character. To ignore case: `text.replaceAll(new RegExp(escapeRegExp(part), 'gi'), replacement)`, with `escapeRegExp` of es-toolkit.
- `strRemoveNewLines(text, replacement = '')`: `text.replaceAll(/\r?\n/g, replacement)`. Of several `\r` before a `\n` it takes the last only.
- `strNoConsecutiveWhitespace`: `text.replaceAll(/\s{2,}/g, ' ')`, or `/\s+/g` to make a space of a single tab or newline too.
- `strSplitAndTrim(text, delimiter)`: `text.split(delimiter).map((part) => part.trim())`, with `.filter(Boolean)` to drop the empty ones.
- `strIsMultiLine`: `text.includes('\n')`.
- `strIsLowerCase`, `strIsUpperCase`: `text === text.toLowerCase()`, `text === text.toUpperCase()`.
- `strParseBoolean`: `text.trim().toLowerCase() === 'true'`.
- `strPrefixCamelCased(name, prefix)`: `prefix + upperFirst(name)`, with `upperFirst` of es-toolkit. `strToGetterMethodName`, `strToSetterMethodName`: the same with `'get'` and `'set'`.
