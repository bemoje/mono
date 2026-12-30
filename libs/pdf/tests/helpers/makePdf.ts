import zlib from 'node:zlib'

const HELVETICA = '<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>'

/** What the tests make PDF files of, from the bytes up. */
export const makePdf = {
  HELVETICA,
  pack,
  toDamagedContent,
  toDamagedPdf,
  toPackedStream,
  toPage,
  toPagesPdf,
  toPageTree,
  toPdf,
  toStream,
  toTextContent,
  toTextPdf,
}

/** The bytes of a PDF file of the objects given, numbered from 1. The first is the catalog. */
function toPdf(objects: readonly string[]): Buffer {
  let file = '%PDF-1.7\n'
  const offsets = objects.map((object, index) => {
    const offset = file.length
    file += `${index + 1} 0 obj\n${object}\nendobj\n`
    return offset
  })
  const size = objects.length + 1
  const entries = offsets.map((offset) => {
    return `${String(offset).padStart(10, '0')} 00000 n \n`
  })
  const xrefOffset = file.length
  file += `xref\n0 ${size}\n0000000000 65535 f \n${entries.join('')}`
  file += `trailer\n<</Size ${size}/Root 1 0 R>>\nstartxref\n${xrefOffset}\n%%EOF\n`
  return Buffer.from(file, 'latin1')
}

/** A stream object. Each character of a string is a byte. */
function toStream(data: string | Buffer, dictionary = ''): string {
  const bytes = typeof data === 'string' ? data : data.toString('latin1')
  return `<<${dictionary}/Length ${bytes.length}>>stream\n${bytes}\nendstream`
}

function toPackedStream(packed: Buffer): string {
  return toStream(packed, '/Filter/FlateDecode')
}

function pack(content: string): Buffer {
  return zlib.deflateSync(Buffer.from(content, 'latin1'))
}

/** The content that shows a text, written in the font `F`. */
function toTextContent(text: string): string {
  return `BT /F 20 Tf 50 100 Td (${text}) Tj ET`
}

/**
 * A PDF file with a page for each content, its font `F` in Helvetica. A content is a stream object, several of them, or
 * nothing.
 */
function toPagesPdf(contents: readonly (string | readonly string[])[]): Buffer {
  const pageIds: number[] = []
  const pageObjects: string[] = []
  const FIRST_PAGE_ID = 4
  for (const content of contents) {
    const streams = [content].flat()
    const pageId = FIRST_PAGE_ID + pageObjects.length
    const references = streams
      .map((_, index) => {
        return `${pageId + 1 + index} 0 R`
      })
      .join(' ')
    pageIds.push(pageId)
    pageObjects.push(toPage(`/Contents [${references}]/Resources<</Font<</F 3 0 R>>>>`), ...streams)
  }
  return toPdf(['<</Type/Catalog/Pages 2 0 R>>', toPageTree(pageIds), HELVETICA, ...pageObjects])
}

function toTextPdf(texts: readonly string[]): Buffer {
  return toPagesPdf(
    texts.map((text) => {
      return toStream(toTextContent(text))
    })
  )
}

/** The object 2 of a file, with the pages of these object numbers. */
function toPageTree(pageIds: readonly number[]): string {
  return `<</Type/Pages/Kids[${pageIds
    .map((id) => {
      return `${id} 0 R`
    })
    .join(' ')}]/Count ${pageIds.length}>>`
}

/** A page of the page tree in the object 2. */
function toPage(entries: string): string {
  return `<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 300]${entries}>>`
}

/** A content that pdf.js reads no text of, and that cannot be unpacked. */
function toDamagedContent(): string {
  const words = Array.from({ length: 400 }, (_, index) => {
    return `word${index}`
  }).join(' ')
  const packed = pack(toTextContent(words))
  // past the header: damage in the first bytes cannot be told from an empty content
  packed.fill(0xff, 40, 60)
  return toPackedStream(packed)
}

/** Three pages, `one`, one whose content is damaged, and `three`. */
function toDamagedPdf(): Buffer {
  return toPagesPdf([toStream(toTextContent('one')), toDamagedContent(), toStream(toTextContent('three'))])
}
