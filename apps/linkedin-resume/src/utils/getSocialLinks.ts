import type { ResumeMediaLink } from '../types/Resume'
import type { ResumeSocial } from '../types/Resume'
import { getPrintableLinks } from './getPrintableLinks'

/** The social profiles that have both a network to show and a URL to open. */
export function getSocialLinks(social: readonly ResumeSocial[] = []): ResumeMediaLink[] {
  return getPrintableLinks(
    social.map(({ network, url }) => {
      return { title: network, url }
    })
  )
}
