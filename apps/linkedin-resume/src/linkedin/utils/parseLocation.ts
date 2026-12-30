import type { ResumeLocation } from '../../types/Resume'

const LETTERS = Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ')
const REGION_NAMES = new Intl.DisplayNames(['en'], { type: 'region', fallback: 'none' })

/**
 * Splits a profile location as 'City, Region, Country' into its fields: the last of several parts is the country, and a
 * lone part is one when it names a country. `countryCode` holds the country's name, not its code.
 */
export function parseLocation(text: string): ResumeLocation {
  const parts = text
    .split(',')
    .map((part) => {
      return part.trim()
    })
    .filter(Boolean)
  const hasCountry = parts.length > 1 || parts.some(isCountryName)
  const country = hasCountry ? parts.pop() : undefined
  const [city = '', ...region] = parts
  return { city, region: region.join(', '), countryCode: country ?? '' }
}

/** Whether it is the English name of a region that has a two-letter code. */
function isCountryName(name: string): boolean {
  return LETTERS.some((first) => {
    return LETTERS.some((second) => {
      return REGION_NAMES.of(`${first}${second}`) === name
    })
  })
}
