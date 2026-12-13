/**
 * A paper's HTML as the pane draws it, and where its references go. The HTML is made by the server (markdown-it with
 * `html: false`); this is a second guard that keeps only what Markdown makes, in the browser's inert parser: nothing
 * runs and nothing is fetched while it is read.
 */
import type { Place } from '../stores/placeState'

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
/** Gone with what is inside them. */
const DROPPED_TAGS = new Set(['embed', 'iframe', 'noscript', 'object', 'script', 'style', 'template'])
const ALLOWED_ATTRIBUTES: Readonly<Record<string, readonly string[]>> = {
  a: ['href', 'data-ref'],
  ol: ['start'],
  code: ['class'],
}
const LANGUAGE_CLASS = /^language-[\w-]+$/
const REFERENCE = /^(Q\d+|LAW-\d+|w-\d+(-[a-z0-9]+)*)$/
const ORDINAL = /^\d{1,6}$/

function isWebAddress(href: string): boolean {
  try {
    const { protocol } = new URL(href)
    return protocol === 'https:' || protocol === 'http:'
  } catch {
    return false
  }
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

/** A link goes where it says only to the web; a name the server made a link of stays one. */
function guardLink(link: Element): void {
  const ref = link.getAttribute('data-ref')
  const href = link.getAttribute('href') ?? ''
  if (ref !== null && REFERENCE.test(ref)) {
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

function altTextSpan(image: Element): HTMLSpanElement {
  const words = document.createElement('span')
  words.className = 'meta'
  words.textContent = `[image: ${image.getAttribute('alt')?.trim() || 'no description'}]`
  return words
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

/** The HTML with only what Markdown makes: images are their alt text, a link not to the web is no link. */
export function safeHtml(html: string): string {
  const { body } = new DOMParser().parseFromString(html, 'text/html')
  keepOnlyMarkdownElements(body)
  return body.innerHTML
}

/** Where a name a paper makes a link of goes: a question in the Inbox, a law in Laws, a piece's page. */
export function placeOfReference(name: string): { readonly place: Place; readonly name: string } | undefined {
  if (!REFERENCE.test(name)) {
    return undefined
  }
  if (name.startsWith('Q')) {
    return { place: 'inbox', name }
  }
  if (name.startsWith('LAW-')) {
    return { place: 'laws', name }
  }
  return { place: `w-${Number(/^w-(\d+)/.exec(name)?.[1])}`, name: '' }
}
