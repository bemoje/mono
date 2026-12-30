import type { ResumeSection } from '../../types/ResumeSection'

/**
 * Get the URL for a LinkedIn page for a given section.
 * @returns The full URL to the LinkedIn details page for the specified section
 */
export function getPageUrl(
  /** The part of the profile address after linkedin.com/in/. */
  username: string,
  section: ResumeSection
): string {
  const url = new URL(`https://www.linkedin.com/in/${username}/`)

  // ! Keep the English (US) locale: the scraping depends on its text and on the
  // structure that comes with it
  url.searchParams.set('locale', 'en_US')

  if (section === 'profile') {
    return url.href
  }

  url.pathname += `details/${section}/`

  return url.href
}
