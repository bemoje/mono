import type { ResumeMediaLink } from '../types/Resume'
import type { ResumeWork } from '../types/Resume'

/** The media links of the company of these roles, each of which holds them, every link once. */
export function getCompanyMediaLinks(roles: readonly ResumeWork[]): ResumeMediaLink[] {
  const links = roles.flatMap((role) => {
    return role.companyMediaLinks ?? []
  })
  const linksByContent = new Map(
    links.map((link) => {
      return [JSON.stringify(link), link]
    })
  )
  return [...linksByContent.values()]
}
