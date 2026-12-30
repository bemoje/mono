import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { injectBrowserHelpers } from '../linkedin/utils/injectBrowserHelpers'
import { it } from 'vitest'
import type { Page } from 'puppeteer'
import { vi } from 'vitest'

/** As much of a DOM element as the injected helpers use. */
class FakeElement {
  readonly nodeType = 1
  parentElement: FakeElement | null = null
  readonly childNodes: (FakeElement | { nodeType: 3; textContent: string })[]

  constructor(
    readonly nodeName: string,
    private readonly attributes: Record<string, string>,
    children: (FakeElement | string)[]
  ) {
    this.childNodes = children.map((child) => {
      if (typeof child === 'string') {
        return { nodeType: 3, textContent: child }
      }
      child.parentElement = this
      return child
    })
  }

  get src(): string {
    return this.getAttribute('src') ?? ''
  }

  get className(): string {
    return this.getAttribute('class') ?? ''
  }

  get textContent(): string {
    return this.childNodes
      .map((node) => {
        return node.textContent
      })
      .join('')
  }

  getAttribute(name: string): string | null {
    return this.attributes[name] ?? null
  }

  hasAttribute(name: string): boolean {
    return name in this.attributes
  }

  contains(other: FakeElement): boolean {
    return other === this || (other.parentElement !== null && this.contains(other.parentElement))
  }

  closest(tag: string): FakeElement | null {
    return this.nodeName === tag.toUpperCase() ? this : (this.parentElement?.closest(tag) ?? null)
  }

  /** Of a selector as `tag`, `tag[name]` or `tag[name="value"]`. */
  querySelectorAll(selector: string): FakeElement[] {
    const [, tag, name, value] = /^(\w+)(?:\[([\w-]+)(?:="([^"]*)")?\])?$/.exec(selector)!
    return this.childNodes.flatMap((node) => {
      if (!(node instanceof FakeElement)) {
        return []
      }
      const isMatch =
        node.nodeName === tag.toUpperCase() &&
        (!name || node.hasAttribute(name)) &&
        (value === undefined || node.getAttribute(name) === value)
      return [...(isMatch ? [node] : []), ...node.querySelectorAll(selector)]
    })
  }

  querySelector(selector: string): FakeElement | null {
    return this.querySelectorAll(selector)[0] ?? null
  }
}

function el(tag: string, ...children: (FakeElement | string)[]): FakeElement {
  return new FakeElement(tag.toUpperCase(), {}, children)
}

function img(src: string): FakeElement {
  return new FakeElement('IMG', { src }, [])
}

function span(text: string): FakeElement {
  return new FakeElement('SPAN', { 'aria-hidden': 'true' }, [text])
}

const LOGO = 'https://media.example.com/logo.png'
const FIRST = 'https://media.example.com/first'
const SECOND = 'https://media.example.com/second'

type MediaLink = { title: string; url: string }

function extractMediaLinks(...children: FakeElement[]): MediaLink[] {
  const entry = el('li', img(LOGO), span('Project'), ...children)
  const { __extractMedia } = globalThis as unknown as {
    __extractMedia: (li: FakeElement) => { mediaLinks: MediaLink[] }
  }
  return __extractMedia(entry).mediaLinks
}

beforeEach(async () => {
  vi.stubGlobal('Node', { TEXT_NODE: 3 })
  const page = {
    evaluate: async (script: () => unknown) => {
      return script()
    },
  }
  await injectBrowserHelpers(page as unknown as Page)
})
afterEach(() => {
  vi.unstubAllGlobals()
})

describe(injectBrowserHelpers.name, () => {
  describe('the media links of an entry', () => {
    it('should pair a file name with the image of its own item', () => {
      const links = extractMediaLinks(
        el('ul', el('li', img(FIRST), span('Untitled')), el('li', img(SECOND), span('deck.pdf')))
      )
      expect(links).toStrictEqual([
        { title: '', url: FIRST },
        { title: 'deck.pdf', url: SECOND },
      ])
    })

    it('should write no link for a file name without an image', () => {
      const links = extractMediaLinks(el('div', img(FIRST), span('a.png')), el('div', span('notes.docx')))
      expect(links).toStrictEqual([{ title: 'a.png', url: FIRST }])
    })

    it('should not give the file name of one list item to the image of another', () => {
      const links = extractMediaLinks(el('ul', el('li', span('notes.docx')), el('li', img(FIRST))))
      expect(links).toStrictEqual([{ title: '', url: FIRST }])
    })

    it('should pair no file name where a block holds more than one image for it', () => {
      const links = extractMediaLinks(el('div', img(FIRST), img(SECOND), span('a.png')))
      expect(links).toStrictEqual([
        { title: '', url: FIRST },
        { title: '', url: SECOND },
      ])
    })

    it('should pair the one image and the one file name of a flat entry', () => {
      expect(extractMediaLinks(img(FIRST), span('a.png'))).toStrictEqual([{ title: 'a.png', url: FIRST }])
    })

    it('should write an external link with its text', () => {
      const anchor = new FakeElement('A', { href: 'https://example.com/demo' }, [span('Demo')])
      expect(extractMediaLinks(anchor)).toStrictEqual([{ title: 'Demo', url: 'https://example.com/demo' }])
    })
  })
})
