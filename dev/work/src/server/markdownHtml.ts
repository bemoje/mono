import MarkdownIt from 'markdown-it'

/** The address on the site of each thing a text may name, by each name it may be written as. */
export type ReferenceTargets = ReadonlyMap<string, string>

// A token of a text's inline part, as much as is asked of one here
type InlineToken = { type: string; hidden: boolean; attrGet: (name: string) => unknown }
// A token as it is asked for its words: a block has its inline part as children
type WordToken = {
  readonly type: string
  readonly content: string
  readonly children: readonly WordToken[] | null
}

const MARKDOWN = new MarkdownIt({ html: false, linkify: true })

// The only addresses a link of a text may go to
const WEB_ADDRESS_PATTERN = /^https?:\/\//i
// A name a text may link: a question, a law, a handle of a work or a task or
// its short form (`w-7`, `t-7`); not inside a path or a longer name
const REFERENCE_PATTERN = /(?<![\w./-])(Q\d+|LAW-\d+|[wt]-\d+(?:-[a-z0-9]+)*)(?![\w./-]*[\w/-])/g

// A link to anything but the web is its words alone: a relative one goes
// nowhere on the site, and another scheme may start a program
MARKDOWN.core.ruler.push('web_links_only', (state) => {
  const isEveryLinkHidden = state.env.isUnlinked === true
  for (const token of state.tokens) {
    hideLinks(token.children ?? [], { isEveryLinkHidden })
  }
})

// No image is fetched: its alternative text stands for it
MARKDOWN.renderer.rules.image = (tokens, index) => {
  return escapeHtml(imageWords(tokens[index]?.content ?? ''))
}

function imageWords(description: string): string {
  return `[image: ${description.trim() || 'no description'}]`
}

function hideLinks(tokens: readonly InlineToken[], { isEveryLinkHidden }: { isEveryLinkHidden: boolean }): void {
  let isHiding = false
  for (const token of tokens) {
    if (token.type === 'link_open') {
      isHiding = isEveryLinkHidden || !WEB_ADDRESS_PATTERN.test(String(token.attrGet('href')))
    }
    if (token.type === 'link_open' || token.type === 'link_close') {
      token.hidden = isHiding
    }
  }
}

function escapeHtml(text: string): string {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
}

/**
 * A text as the site draws it: Markdown made HTML by markdown-it with
 * `html: false`, so no HTML of the text's own gets through, only a link to the
 * web stays one, an image is its alternative text, and what it names (a
 * question, a law, a work) is made a link to it.
 */
export function markdownHtml(text: string, targets: ReferenceTargets): string {
  return linkReferences(MARKDOWN.render(text), targets)
}

// `html` with what its text names made into links. Only in text: never inside a
// tag, a link or code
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

// `text` with what it names made into links that jump to it, by a data
// attribute
function linkReferencesInText(text: string, targets: ReferenceTargets): string {
  // Not inside a path or a longer name: the path of a paper holds the handle of
  // its work, but names a file, not the work
  return text.replaceAll(REFERENCE_PATTERN, (name: string) => {
    const address = targets.get(name)
    return address === undefined ? name : `<a href="#" data-ref="${escapeHtml(address)}">${name}</a>`
  })
}

/** A text as above, one paragraph without its `<p>`: for a text that stands in a row. */
export function rowHtml(text: string, targets: ReferenceTargets): string {
  const html = markdownHtml(text, targets)
  const paragraph = /^<p>([\s\S]*)<\/p>\n?$/.exec(html)?.[1]
  return paragraph === undefined || paragraph.includes('<p>') ? html : paragraph
}

/** A title, or a text inside a link or a button: inline, and with no link of its own. */
export function titleHtml(text: string): string {
  return MARKDOWN.renderInline(text, { isUnlinked: true })
}

/** A text with the marks of its Markdown taken off, in one line: for a place that draws no HTML. */
export function plainText(text: string): string {
  return wordsOf(MARKDOWN.parse(text, {}))
}

/** The same of a title, which is no list and no heading, however it begins. */
export function plainTitle(text: string): string {
  return wordsOf(MARKDOWN.parseInline(text, {}))
}

function wordsOf(tokens: readonly WordToken[]): string {
  return tokens
    .map((token) => {
      return token.children ? token.children.map(inlineWordsOf).join('') : token.content
    })
    .join(' ')
    .replaceAll(/\s+/g, ' ')
    .trim()
}

function inlineWordsOf({ type, content }: WordToken): string {
  if (type === 'softbreak' || type === 'hardbreak') {
    return ' '
  }
  return type === 'image' ? imageWords(content) : content
}

/** A paper's text as HTML: Markdown when its `fileName` ends in `.md`, any other text in a `<pre>`. */
export function paperHtml(fileName: string, text: string, targets: ReferenceTargets): string {
  return fileName.toLowerCase().endsWith('.md') ? markdownHtml(text, targets) : `<pre>${escapeHtml(text)}</pre>`
}
