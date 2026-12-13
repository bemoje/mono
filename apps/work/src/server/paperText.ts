/**
 * A text as the site draws it: Markdown made HTML by markdown-it with `html: false`, so no HTML of the text's own
 * gets through, and what the text names (`Q12`, `LAW-3`, a piece) made a link to it.
 */
import MarkdownIt from 'markdown-it'

/** What a reference in a text may name: ids, and the pieces of work by their number. */
export type Known = {
  readonly ids: ReadonlySet<string>
  /** A piece's id by its number. */
  readonly pieces: ReadonlyMap<number, string>
}

const markdown = new MarkdownIt({ html: false, linkify: true })

function escapeHtml(text: string): string {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
}

/** `text` with what it names made into links that jump to it (`data-ref`): `Q12`, `LAW-3`, a piece's handle and `w-7`. */
function withReferencesInText(text: string, known: Known): string {
  // Not inside a path or a longer name: `.work/2026-12-12-w-46-x/notes.md` names a file, not the piece
  return text.replaceAll(/(?<![\w./-])(Q\d+|LAW-\d+|w-\d+(?:-[a-z0-9]+)*)(?![\w./-]*[\w/-])/g, (name: string) => {
    const id = /^w-\d+$/.test(name) ? known.pieces.get(Number(name.slice('w-'.length))) : name
    return id && known.ids.has(id) ? `<a href="#" data-ref="${escapeHtml(id)}">${name}</a>` : name
  })
}

/** `html` with what its text names made into links. Only in text: never inside a tag, a link or code. */
function withReferences(html: string, known: Known): string {
  let depthInLinkOrCode = 0
  return html
    .split(/(<[^>]*>)/)
    .map((part) => {
      if (/^<(a|code|pre)\b/i.test(part)) {
        depthInLinkOrCode += 1
      } else if (/^<\/(a|code|pre)>/i.test(part) && depthInLinkOrCode > 0) {
        depthInLinkOrCode -= 1
      }
      const isText = !part.startsWith('<') && depthInLinkOrCode === 0
      return isText ? withReferencesInText(part, known) : part
    })
    .join('')
}

/** Markdown of a line, as inline HTML. */
export function inlineHtml(text: string, known: Known): string {
  return withReferences(markdown.renderInline(text), known)
}

/** Markdown of blocks, as HTML. */
export function blockHtml(text: string, known: Known): string {
  return withReferences(markdown.render(text), known)
}

/** A paper's text as HTML: Markdown made, any other text in a `pre`. */
export function paperHtml(name: string, text: string, known: Known): string {
  return name.toLowerCase().endsWith('.md') ? blockHtml(text, known) : `<pre>${escapeHtml(text)}</pre>`
}
