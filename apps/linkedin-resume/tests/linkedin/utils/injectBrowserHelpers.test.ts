import { afterAll } from 'vitest'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { injectBrowserHelpers } from '../../../src/linkedin/utils/injectBrowserHelpers'
import { it } from 'vitest'
import type { Logger } from '@bemoje/node/Logger'
import type { Page } from 'puppeteer'
import type { Browser } from 'puppeteer'
import { scrapeExperience } from '../../../src/linkedin/scrapeExperience'
import { vi } from 'vitest'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

const APP_PATH = await vi.hoisted(async () => {
  const { mkdtempSync } = await import('node:fs')
  const { tmpdir } = await import('node:os')
  return mkdtempSync(`${tmpdir()}/linkedin-resume-`)
})

vi.mock('../../../src/constants', () => {
  return { SCRAPE_PATH: APP_PATH }
})
vi.mock('../../../src/userConfigFile', () => {
  return {
    userConfigFile: {
      load: () => {
        return { username: 'jane-doe' }
      },
    },
  }
})
vi.mock('../../../src/linkedin/utils/autoScroll', () => {
  return { autoScroll: vi.fn() }
})

afterAll(async () => {
  await removeWhenFree(APP_PATH)
})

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

  get children(): FakeElement[] {
    return this.childNodes.filter((node) => {
      return node instanceof FakeElement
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

  compareDocumentPosition(other: FakeElement): number {
    if (other === this) {
      return 0
    }
    if (other.contains(this)) {
      return 8 | 2
    }
    if (this.contains(other)) {
      return 16 | 4
    }
    const order = this.root.descendants()
    return order.indexOf(other) < order.indexOf(this) ? 2 : 4
  }

  private get root(): FakeElement {
    return this.parentElement?.root ?? this
  }

  private descendants(): FakeElement[] {
    return this.children.flatMap((child) => {
      return [child, ...child.descendants()]
    })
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

/** A text that the page greys out, as it does dates and locations. */
function muted(text: string): FakeElement {
  return new FakeElement('SPAN', { class: 't-14 t-normal t-black--light' }, [span(text)])
}

const LOGO = 'https://media.example.com/logo.png'
const FIRST = 'https://media.example.com/first'
const SECOND = 'https://media.example.com/second'

type MediaLink = { title: string; url: string; description?: string }

function extractMedia(...children: FakeElement[]): { mediaLinks: MediaLink[]; contentTexts: string[] } {
  const entry = el('li', img(LOGO), span('Project'), ...children)
  const { __extractMedia } = globalThis as unknown as {
    __extractMedia: (li: FakeElement) => { mediaLinks: MediaLink[]; contentTexts: string[] }
  }
  return __extractMedia(entry)
}

function extractMediaLinks(...children: FakeElement[]): MediaLink[] {
  return extractMedia(...children).mediaLinks
}

function anchor(href: string, ...children: FakeElement[]): FakeElement {
  return new FakeElement('A', { href }, children)
}

beforeEach(async () => {
  vi.stubGlobal('Node', { TEXT_NODE: 3, DOCUMENT_POSITION_PRECEDING: 2, DOCUMENT_POSITION_FOLLOWING: 4 })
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
        { title: 'Untitled', url: FIRST },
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
      const link = anchor('https://example.com/demo', span('Demo'))
      expect(extractMediaLinks(link)).toStrictEqual([{ title: 'Demo', url: 'https://example.com/demo' }])
    })
  })

  describe('the attachments with a title that is no file name', () => {
    const URL = 'https://example.com/demo'

    it('should title an image by the first text of its list item, and keep the rest as its description', () => {
      const item = el('li', img(FIRST), span('My talk'), span('About it'))
      expect(extractMedia(el('ul', item))).toStrictEqual({
        mediaLinks: [{ title: 'My talk', url: FIRST, description: 'About it' }],
        contentTexts: ['Project'],
        mutedTexts: [],
      })
    })

    it('should lead an image in a link where the link leads', () => {
      const item = el('li', anchor(URL, img(FIRST)), span('Article'))
      expect(extractMediaLinks(el('ul', item))).toStrictEqual([{ title: 'Article', url: URL }])
    })

    it('should write one titled link for a thumbnail beside a link with the title', () => {
      const item = el('li', anchor(URL, img(FIRST)), anchor(URL, span('Article'), span('About it')))
      expect(extractMediaLinks(el('ul', item))).toStrictEqual([
        { title: '', url: URL },
        { title: 'Article', url: URL, description: 'About it' },
      ])
    })

    it('should keep the texts of an item that no link can be titled by', () => {
      const item = el('li', img(FIRST), img(SECOND), span('Two pictures'))
      expect(extractMedia(el('ul', item)).contentTexts).toStrictEqual(['Project', 'Two pictures'])
    })
  })

  describe('the texts of an entry', () => {
    const URL = 'https://example.com/demo'

    it.each([
      ['in a list item of its own', el('ul', el('li', span('I wrote report.pdf')))],
      ['before an attachment', el('div', span('I wrote report.pdf'), img(FIRST), span('a.png'))],
      ['after the file name of an attachment', el('div', img(FIRST), span('a.png'), span('I wrote report.pdf'))],
    ])('should keep a sentence that ends like a file name %s', (_, content) => {
      expect(extractMedia(content).contentTexts).toStrictEqual(['Project', 'I wrote report.pdf'])
    })

    it('should tell which texts the page greys out', () => {
      const entry = el('li', span('Developer'), muted('Aarhus'), span('Text'))
      const { __extractMedia } = globalThis as unknown as {
        __extractMedia: (li: FakeElement) => { mutedTexts: string[] }
      }
      expect(__extractMedia(entry).mutedTexts).toStrictEqual(['Aarhus'])
    })

    it('should leave out all of an attachment that begins its list item', () => {
      const item = el('li', anchor(URL, img(FIRST)), span('Title'), span('About it'))
      expect(extractMedia(span('Text'), el('ul', item)).contentTexts).toStrictEqual(['Project', 'Text'])
    })

    it('should leave out only the file name and the link of an attachment among other texts', () => {
      const texts = extractMedia(span('Text'), img(FIRST), span('a.png'), anchor(URL, span('Demo')), span('More'))
      expect(texts.contentTexts).toStrictEqual(['Project', 'Text', 'More'])
    })

    it('should keep a text that an attachment holds too where it stands on its own', () => {
      const item = el('li', img(FIRST), span('Aarhus'))
      expect(extractMedia(span('Aarhus'), el('ul', item)).contentTexts).toStrictEqual(['Project', 'Aarhus'])
    })

    it('should keep a text with a link in it', () => {
      const text = new FakeElement('SPAN', { 'aria-hidden': 'true' }, ['See ', anchor(URL, el('b', 'here'))])
      expect(extractMedia(el('ul', el('li', text))).contentTexts).toStrictEqual(['Project', 'See here'])
    })

    it('should keep the name of an entry that is a link', () => {
      const entry = el('li', anchor(URL, span('Tool')), span('Jan 2024'))
      const { __extractMedia } = globalThis as unknown as {
        __extractMedia: (li: FakeElement) => { contentTexts: string[] }
      }
      expect(__extractMedia(entry).contentTexts).toStrictEqual(['Tool', 'Jan 2024'])
    })

    it('should leave out the label of the contributors', () => {
      expect(extractMedia(span('Other contributors')).contentTexts).toStrictEqual(['Project'])
    })
  })
})

/** What the experience scraper writes for a page that lists the one entry. */
async function scrapeEntry(entry: FakeElement): Promise<{ position: string; location: string }[]> {
  const container = el('div', el('ul', entry))
  vi.stubGlobal('document', {
    querySelector: () => {
      return container
    },
  })
  const page = {
    goto: vi.fn(),
    waitForSelector: vi.fn(),
    close: vi.fn(),
    evaluate: async (script: unknown) => {
      return typeof script === 'function' ? script() : undefined
    },
  }
  const browser = {
    newPage: async () => {
      return page
    },
  } as unknown as Browser
  await scrapeExperience(browser, {}, { log: vi.fn() } as unknown as Logger)
  return fs.readJson(`${APP_PATH}/experience-scraped.json`)
}

describe(scrapeExperience.name, () => {
  const role = (position: string, dates: string, ...children: FakeElement[]): FakeElement => {
    return el('li', span(position), muted(dates), muted('Aarhus'), ...children)
  }

  it.each([
    ['in a list item of its own', el('ul', el('li', img(FIRST), span('a.pdf')))],
    ['in no list item of its own', el('div', img(FIRST), span('a.pdf'))],
  ])('should keep the later roles of a company when an earlier one has an attachment %s', async (_, media) => {
    const roles = await scrapeEntry(
      el(
        'li',
        img(LOGO),
        span('Acme'),
        span('3 yrs'),
        el(
          'ul',
          role('Lead', 'Jan 2024 - Present · 1 yr', media),
          role('Developer', 'Jan 2022 - Dec 2023 · 2 yrs')
        )
      )
    )
    expect(
      roles.map(({ position, location }) => {
        return [position, location]
      })
    ).toStrictEqual([
      ['Lead', 'Aarhus'],
      ['Developer', 'Aarhus'],
    ])
  })

  it('should keep the next role and the description of a grouped role without a location', async () => {
    const lead = el('li', span('Lead'), muted('Jan 2024 - Present · 1 yr'), el('ul', el('li', span('Led it'))))
    const developer = el('li', span('Developer'), muted('Jan 2022 - Dec 2023 · 2 yrs'))
    const tester = role('Tester', 'Jan 2021 - Dec 2021 · 1 yr')
    const roles = await scrapeEntry(
      el('li', img(LOGO), span('Acme'), span('4 yrs'), el('ul', lead, developer, tester))
    )
    expect(roles).toMatchObject([
      { position: 'Lead', location: '', summary: 'Led it' },
      { position: 'Developer', location: '', summary: '' },
      { position: 'Tester', location: 'Aarhus' },
    ])
  })

  it('should give a single role without a location none, and its whole description', async () => {
    const description = el('ul', el('li', span('Built the thing')))
    const entry = el('li', img(LOGO), span('Developer'), span('Acme'), muted('2022 · 1 yr'), description)
    expect(await scrapeEntry(entry)).toMatchObject([{ location: '', summary: 'Built the thing' }])
  })

  it('should not take the skills of a role for its location', async () => {
    const skills = el('ul', el('li', span('Skills: Go · Remote')))
    const entry = el('li', img(LOGO), span('Developer'), span('Acme'), muted('2022 · 1 yr'), skills)
    expect(await scrapeEntry(entry)).toMatchObject([{ location: '', skills: ['Go', 'Remote'] }])
  })

  it.each(['Aarhus, Denmark · Remote', 'Hybrid'])(
    'should take "%s" for a location though the page does not grey it out',
    async (location) => {
      const entry = el('li', img(LOGO), span('Developer'), span('Acme'), muted('2022 · 1 yr'), span(location))
      const [{ location: written }] = await scrapeEntry(entry)
      expect(written).toBe(location.replace(' · Remote', ''))
    }
  )
})
