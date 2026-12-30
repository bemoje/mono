import type { ResumeProfile } from '../types/Resume'

/** A scrape that failed leaves no name, or none of the contact info, which is read last. */
export function isWholeProfile(profile: Partial<ResumeProfile>): profile is ResumeProfile {
  return Boolean(profile.name) && typeof profile.email === 'string'
}
