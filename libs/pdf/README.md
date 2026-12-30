# @bemoje/pdf

Read the text of the pages of a PDF file, and split it into a file for each page.

## Exports

<!-- EXPORTS_START generated, overwritten -->

- [**pdfGetPageTexts**](./src/pdfGetPageTexts.ts): Reads the text of all the pages of a PDF file at once. A page with no text, as a scanned one, is `''`.
- [**pdfIteratePageTexts**](./src/pdfIteratePageTexts.ts): Reads the text of the pages of a PDF file, each when it is asked for. A page with no text, as a scanned one, is `''`.
- [**pdfSplitPages**](./src/pdfSplitPages.ts): Writes each page of a PDF file to a file of its own, named by its number, with zeros in front to the same length. Each has the password of the file, when it has one. Makes the directory and replaces files of the same name.

Types:

- [**PdfOptions**](./src/types/PdfOptions.ts): What every function that opens a PDF file takes.
- [**PdfPageTextsOptions**](./src/types/PdfPageTextsOptions.ts): Which pages to read the text of: all of them when none is given.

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

### Text

- A page with no text, as a scanned one, is `''`: there is no text recognition.
- A page with no text throws when its content is seen to be damaged. Some damage cannot be told from an empty page, as in the first bytes of the content: that is `''`. Other damaged text is left out, as in a PDF reader.
- Some Chinese, Japanese and Korean files name a character map in place of holding it. Their pages throw until `pdfjs-dist` is installed, which has the maps.

### Split files

- Each has the password of the file, when it has one.
- A page looks as it did, with its links to the web and its form fields. It holds nothing of the other pages, so a link to one of them is left out.
- Each has the title, the author and the attachments of the whole file.
- A damaged page that cannot be copied throws, and the files of the pages before it stay.
