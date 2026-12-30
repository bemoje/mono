import type { ResumeMediaLink } from '../types/Resume'

/** The links that have both a text to show and a URL to open. */
export function getPrintableLinks(links: readonly ResumeMediaLink[] = []): ResumeMediaLink[] {
  return links.filter((link) => {
    return Boolean(link.title && link.url)
  })
}
