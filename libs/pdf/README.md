# @bemoje/pdf

Read the text of the pages of a PDF file, and split it into a file for each page.

## Exports

<!-- EXPORTS_START generated, overwritten -->

- [**pdfGetPageTexts**](./src/pdfGetPageTexts.ts): Reads the text of the pages of a PDF file, as `pdfIteratePageTexts` does, all at once.
- [**pdfIteratePageTexts**](./src/pdfIteratePageTexts.ts): Reads the text of the pages of a PDF file, each when it is asked for. A page with no text, as a scanned one, is `''`.
- [**pdfSplitPages**](./src/pdfSplitPages.ts): Writes each page of a PDF file to a file of its own, without a password: `1.pdf`, `2.pdf`, with zeros in front to the same length. Makes the folder and replaces files of the same name.

<!-- EXPORTS_END -->

## Installation

```bash
npm install @bemoje/pdf
```

## Usage

```ts
import { pdfGetPageTexts, pdfIteratePageTexts, pdfSplitPages } from '@bemoje/pdf'

await pdfGetPageTexts('book.pdf') // ['text of page 1', 'text of page 2', ...]

// pages count from 1, and `end` is included
for await (const text of pdfIteratePageTexts('book.pdf', { begin: 2, end: 3, password: 'secret' })) {
  console.log(text)
}

await pdfSplitPages('book.pdf', 'pages') // ['pages/1.pdf', 'pages/2.pdf', ...]
```

A page with no text, as a scanned one, is `''`: there is no text recognition. The files of a split have no password.
