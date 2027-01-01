import { afterAll } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import type { Logger } from '@bemoje/node/Logger'
import { renderResumeHtml } from '../src/renderResumeHtml'
import { renderResumeJson } from '../src/renderResumeJson'
import { renderResumeMd } from '../src/renderResumeMd'
import { vi } from 'vitest'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

const APP_PATH = await vi.hoisted(async () => {
  const { mkdtempSync } = await import('node:fs')
  const { tmpdir } = await import('node:os')
  return mkdtempSync(`${tmpdir()}/linkedin-resume-`)
})

vi.mock('../src/constants', () => {
  return { DIST_PATH: `${APP_PATH}/dist`, SCRAPE_PATH: `${APP_PATH}/scrape` }
})
vi.mock('../src/userConfigFile', () => {
  return {
    userConfigFile: {
      load: () => {
        return { username: 'jane-doe', social: [] }
      },
    },
  }
})

const logger = { log: vi.fn() } as unknown as Logger

const PROFILE = {
  name: 'Jane Doe',
  headline: 'Developer',
  image: '',
  email: '',
  phone: '',
  location: { city: 'Aarhus', region: '', countryCode: 'Denmark' },
  social: [],
} as const

beforeEach(async () => {
  await removeWhenFree(APP_PATH)
})
afterAll(async () => {
  await removeWhenFree(APP_PATH)
})

function writeScraped(section: string, data: unknown): Promise<void> {
  return fs.outputJson(`${APP_PATH}/scrape/${section}-scraped.json`, data)
}

describe(renderResumeJson.name, () => {
  it('should refuse to render when no profile was scraped', async () => {
    await expect(renderResumeJson(logger)).rejects.toThrow(/nothing to render/i)
    expect(await fs.pathExists(`${APP_PATH}/dist/resume.json`)).toBe(false)
  })

  it.each([
    ['only the social links', { social: [] }],
    ['no contact info', { ...PROFILE, email: undefined, phone: undefined }],
    ['no name', { ...PROFILE, name: '' }],
  ])('should refuse to render a profile with %s', async (_, profile) => {
    await writeScraped('profile', profile)
    await expect(renderResumeJson(logger)).rejects.toThrow(/nothing to render/i)
  })

  it('should write the resume of a whole profile', async () => {
    await writeScraped('profile', PROFILE)
    await renderResumeJson(logger)
    expect((await fs.readJson(`${APP_PATH}/dist/resume.json`)).basics).toStrictEqual(PROFILE)
  })
})

const MEDIA_LINKS = [
  { title: '', url: '' },
  { title: 'no-url.png', url: '' },
  { title: '', url: 'https://example.com/untitled' },
  { title: 'Demo', url: 'https://example.com/demo' },
] as const

async function writeResume(mediaLinks: readonly { title: string; url: string }[]): Promise<void> {
  const project = { name: 'Tool', startDate: '2025-01', endDate: '', mediaLinks }
  await fs.outputJson(`${APP_PATH}/dist/resume.json`, { basics: PROFILE, projects: [project] })
}

describe(renderResumeMd.name, () => {
  it('should print only the media links that have a title and a URL', async () => {
    await writeResume(MEDIA_LINKS)
    await renderResumeMd(logger)
    const md = await fs.readFile(`${APP_PATH}/dist/resume.md`, 'utf8')
    expect(md.match(/\[[^\]]*\]\([^)]*example\.com[^)]*\)|\[[^\]]*\]\(\)/g)).toStrictEqual([
      '[Demo](https://example.com/demo)',
    ])
  })
})

describe(renderResumeHtml.name, () => {
  it('should print only the media links that have a title and a URL', async () => {
    await writeResume(MEDIA_LINKS)
    await renderResumeHtml(logger)
    const html = await fs.readFile(`${APP_PATH}/dist/resume.html`, 'utf8')
    expect(html.match(/class="media-link"/g)).toHaveLength(1)
    expect(html).toContain('href="https://example.com/demo"')
  })

  it('should print no media links block when none can be printed', async () => {
    await writeResume(MEDIA_LINKS.slice(0, 3))
    await renderResumeHtml(logger)
    expect(await fs.readFile(`${APP_PATH}/dist/resume.html`, 'utf8')).not.toContain('media-link')
  })
})

describe('the renderers', () => {
  const RENDERERS = [
    ['resume.html', renderResumeHtml],
    ['resume.md', renderResumeMd],
  ] as const

  async function render([file, renderer]: (typeof RENDERERS)[number], resume: object): Promise<string> {
    await fs.outputJson(`${APP_PATH}/dist/resume.json`, resume)
    await renderer(logger)
    return fs.readFile(`${APP_PATH}/dist/${file}`, 'utf8')
  }

  it.each(RENDERERS)('should print no social link to %s without a URL', async (...renderer) => {
    const social = [
      { network: 'Blank', username: 'jane', url: '' },
      { network: 'GitHub', username: 'jane', url: 'https://example.com/jane' },
    ]
    const output = await render(renderer, { basics: { ...PROFILE, social } })
    expect(output).not.toContain('Blank')
    expect(output).toContain('GitHub')
  })

  it.each(RENDERERS)('should write %s for entries with empty and missing values', async (...renderer) => {
    const entry = { name: '', position: '', startDate: '', endDate: '' }
    const output = await render(renderer, {
      basics: PROFILE,
      work: [entry],
      education: [{}],
      recommendations: [{ name: '' }],
    })
    expect(output).not.toContain('Present')
    expect(output).not.toContain('undefined - ')
  })

  it('should show a placeholder for a logo without a name', async () => {
    const html = await render(RENDERERS[0], { basics: PROFILE, education: [{ name: ' ' }, {}] })
    expect(html.match(/<div class="logo-placeholder">\?<\/div>/g)).toHaveLength(2)
  })

  it.each(RENDERERS)('should print the end alone to %s of a range without a start', async (...renderer) => {
    const education = [{ name: 'School', startDate: '', endDate: '2020-06' }]
    const output = await render(renderer, { basics: PROFILE, education })
    expect(output).toContain('Jun 2020')
    expect(output).not.toContain('Present')
  })
})

function workEntry(fields: object): object {
  return { name: 'Acme', position: 'Lead', startDate: '2025-01', endDate: '', ...fields }
}

function link(name: string): { title: string; url: string } {
  return { title: name, url: `https://example.com/${name}` }
}

const EMPTY = { title: '', url: 'https://example.com/untitled' } as const

describe.each([
  ['resume.html', renderResumeHtml, /href="https:\/\/example\.com\/([\w-]*)"/g],
  ['resume.md', renderResumeMd, /\]\(https:\/\/example\.com\/([\w-]*)\)/g],
])('the media links in %s', (file, render, linkPattern) => {
  async function renderedLinks(resume: object): Promise<string[]> {
    await fs.outputJson(`${APP_PATH}/dist/resume.json`, { basics: PROFILE, ...resume })
    await render(logger)
    const text = await fs.readFile(`${APP_PATH}/dist/${file}`, 'utf8')
    return [...text.matchAll(linkPattern)].map((match) => {
      return match[1]
    })
  }

  it('should hold those of a single role and of its company', async () => {
    const work = [workEntry({ mediaLinks: [link('role'), EMPTY], companyMediaLinks: [link('company'), EMPTY] })]
    expect(await renderedLinks({ work })).toStrictEqual(['role', 'company'])
  })

  it('should hold those of a company with several roles once, above its roles', async () => {
    const work = [
      workEntry({ mediaLinks: [link('lead')], companyMediaLinks: [link('company'), EMPTY] }),
      workEntry({ position: 'Developer', mediaLinks: [link('developer'), EMPTY] }),
    ]
    expect(await renderedLinks({ work })).toStrictEqual(['company', 'lead', 'developer'])
  })

  it('should show the description of one beside its title', async () => {
    const media = [{ ...link('talk'), description: 'About the talk' }]
    await renderedLinks({ education: [{ name: 'Uni', mediaLinks: media }] })
    expect(await fs.readFile(`${APP_PATH}/dist/${file}`, 'utf8')).toContain('About the talk')
  })

  it('should hold those of an education', async () => {
    const education = [{ name: 'Uni', startDate: '2020', endDate: '2022', mediaLinks: [link('thesis'), EMPTY] }]
    expect(await renderedLinks({ education })).toStrictEqual(['thesis'])
  })
})

describe(`${renderResumeJson.name} social profiles`, () => {
  async function writtenUrls(url: string | undefined): Promise<string[]> {
    await writeScraped('profile', { ...PROFILE, social: [{ network: 'GitHub', username: 'jane', url }] })
    await renderResumeJson(logger)
    const { basics } = await fs.readJson(`${APP_PATH}/dist/resume.json`)
    return basics.social.map((profile: { url: string }) => {
      return profile.url
    })
  }

  it.each([
    ['github.com/jane', 'https://github.com/jane'],
    ['  www.example.com/a b ', 'https://www.example.com/a%20b'],
    ['http://example.com/jane', 'http://example.com/jane'],
    ['mailto:jane@example.com', 'mailto:jane@example.com'],
  ])('should write "%s" as the whole URL "%s"', async (given, written) => {
    expect(await writtenUrls(given)).toStrictEqual([written])
  })

  it.each([undefined, '', 'jane', '@jane', 'jane@example.com', 'my page.com', 'https://'])(
    'should leave out "%s", which is no URL',
    async (given) => {
      expect(await writtenUrls(given)).toStrictEqual([])
    }
  )

  it('should write none without a URL', async () => {
    const github = { network: 'GitHub', username: 'jane', url: 'https://github.com/jane' }
    await writeScraped('profile', { ...PROFILE, social: [{ network: 'X', username: 'jane', url: '' }, github] })
    await renderResumeJson(logger)
    expect((await fs.readJson(`${APP_PATH}/dist/resume.json`)).basics.social).toStrictEqual([github])
  })
})
