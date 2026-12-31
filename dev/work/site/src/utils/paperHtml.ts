import { isReference } from './references'

const ALLOWED_TAGS = new Set([
  'a',
  'blockquote',
  'br',
  'code',
  'em',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'hr',
  'li',
  'ol',
  'p',
  'pre',
  's',
  'strong',
  'table',
  'tbody',
  'td',
  'th',
  'thead',
  'tr',
  'ul',
])
// Gone with what is inside them.
const DROPPED_TAGS = new Set(['embed', 'iframe', 'noscript', 'object', 'script', 'style', 'template'])
const ALLOWED_ATTRIBUTES: Readonly<Record<string, readonly string[]>> = {
  a: ['href', 'data-ref'],
  ol: ['start'],
  code: ['class'],
}
const LANGUAGE_CLASS = /^language-[\w-]+$/
const ORDINAL = /^\d{1,6}$/

/** The words of a server-made HTML: for a tooltip, or another place that draws no HTML. */
export function wordsOfHtml(html: string): string {
  return new DOMParser().parseFromString(html, 'text/html').body.textContent.trim()
}

/**
 * The HTML of a paper with only what Markdown makes: images are their alt text, a link not to the web is no link.
 * The server already makes it with raw HTML off; this is a second guard, in the browser's inert parser: nothing
 * runs and nothing is fetched while it is read.
 */
export function safeHtml(html: string): string {
  const { body } = new DOMParser().parseFromString(html, 'text/html')
  keepOnlyMarkdownElements(body)
  return body.innerHTML
}

function keepOnlyMarkdownElements(parent: Element): void {
  for (const child of [...parent.children]) {
    const tag = child.localName
    if (tag === 'img') {
      child.replaceWith(altTextSpan(child))
    } else if (DROPPED_TAGS.has(tag)) {
      child.remove()
    } else {
      keepOnlyMarkdownElements(child)
      if (ALLOWED_TAGS.has(tag)) {
        removeDisallowedAttributes(child)
        if (tag === 'a') {
          guardLink(child)
        }
      } else {
        child.replaceWith(...child.childNodes)
      }
    }
  }
}

function altTextSpan(image: Element): HTMLSpanElement {
  const words = document.createElement('span')
  words.className = 'meta'
  words.textContent = `[image: ${image.getAttribute('alt')?.trim() || 'no description'}]`
  return words
}

function removeDisallowedAttributes(element: Element): void {
  const allowed = ALLOWED_ATTRIBUTES[element.localName] ?? []
  for (const { name } of [...element.attributes]) {
    if (!allowed.includes(name)) {
      element.removeAttribute(name)
    }
  }
  const kind = element.getAttribute('class')
  if (kind !== null && !LANGUAGE_CLASS.test(kind)) {
    element.removeAttribute('class')
  }
  const start = element.getAttribute('start')
  if (start !== null && !ORDINAL.test(start)) {
    element.removeAttribute('start')
  }
}

// A link goes where it says only to the web; a name the server made a link of
// stays one.
function guardLink(link: Element): void {
  const ref = link.getAttribute('data-ref')
  const href = link.getAttribute('href') ?? ''
  if (ref !== null && isReference(ref)) {
    link.setAttribute('href', '#')
  } else if (isWebAddress(href)) {
    link.setAttribute('target', '_blank')
    link.setAttribute('rel', 'noopener noreferrer')
    link.removeAttribute('data-ref')
  } else {
    link.removeAttribute('href')
    link.removeAttribute('data-ref')
  }
}

function isWebAddress(href: string): boolean {
  try {
    const { protocol } = new URL(href)
    return protocol === 'https:' || protocol === 'http:'
  } catch {
    return false
  }
}
