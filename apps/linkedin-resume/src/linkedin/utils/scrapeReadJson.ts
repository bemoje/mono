import type { ResumeSection } from '../../types/ResumeSection'
import { SCRAPE_PATH } from '../../constants'
import fs from 'fs-extra'
import pathe from 'pathe'

/**
 * Read scraped section data from a JSON file in the scrape directory.
 * @param section The resume section to read (used for filename)
 * @returns The parsed data from the JSON file
 */
export async function scrapeReadJson<Ret>(section: ResumeSection) {
  const filepath = pathe.join(SCRAPE_PATH, `${section}-scraped.json`)
  return (await fs.pathExists(filepath)) ? ((await fs.readJson(filepath)) as Ret) : ([] as unknown as Ret)
}
