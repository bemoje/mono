/**
 * A text as the site draws it: Markdown made HTML by markdown-it with `html: false`, so no HTML of the text's own
 * gets through, and what the text names (`Q12`, `LAW-3`, a work) made a link to it.
 */
import MarkdownIt from 'markdown-it'

/** What a reference in a text may name: ids, and the works and tasks by their number. */
export type ReferenceTargets = {
  readonly ids: ReadonlySet<string>
  /** A work's handle by its number. */
  readonly works: ReadonlyMap<number, string>
  /** A task's handle by its number. */
  readonly tasks: ReadonlyMap<number, string>
}

const MARKDOWN = new MarkdownIt({ html: false, linkify: true })

/** A name a text may link: `Q12`, `LAW-3`, a handle of a work or a task or its `w-7`, `t-7`; not inside a path or a longer name. */
const REFERENCE_PATTERN = /(?<![\w./-])(Q\d+|LAW-\d+|[wt]-\d+(?:-[a-z0-9]+)*)(?![\w./-]*[\w/-])/g

function escapeHtml(text: string): string {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
}

/** What a name stands for: a short name of a work or a task gives its handle; any other name is its own id. */
function referencedId(name: string, targets: ReferenceTargets): string | undefined {
  const short = /^([wt])-(\d+)$/.exec(name)
  if (!short) {
    return name
  }
  const handles = short[1] === 'w' ? targets.works : targets.tasks
  return handles.get(Number(short[2]))
}

/** `text` with what it names made into links that jump to it (`data-ref`): `Q12`, `LAW-3`, a handle and `w-7`, `t-7`. */
function linkReferencesInText(text: string, targets: ReferenceTargets): string {
  // Not inside a path or a longer name: `.work/2026-12-12-w-46-x/notes.md` names a file, not the work
  return text.replaceAll(REFERENCE_PATTERN, (name: string) => {
    const id = referencedId(name, targets)
    return id && targets.ids.has(id) ? `<a href="#" data-ref="${escapeHtml(id)}">${name}</a>` : name
  })
}

/** `html` with what its text names made into links. Only in text: never inside a tag, a link or code. */
function linkReferences(html: string, targets: ReferenceTargets): string {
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
      return isText ? linkReferencesInText(part, targets) : part
    })
    .join('')
}

/** Markdown as HTML, what it names made links. */
export function markdownHtml(text: string, targets: ReferenceTargets): string {
  return linkReferences(MARKDOWN.render(text), targets)
}

/** A paper's text as HTML: Markdown when its `fileName` ends in `.md`, any other text in a `pre`. */
export function paperHtml(fileName: string, text: string, targets: ReferenceTargets): string {
  return fileName.toLowerCase().endsWith('.md') ? markdownHtml(text, targets) : `<pre>${escapeHtml(text)}</pre>`
}
