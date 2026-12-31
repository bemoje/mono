import type { ResumeSection } from '../../types/ResumeSection'
import { SCRAPE_PATH } from '../../constants'
import fs from 'fs-extra'
import upath from 'upath'

/**
 * Read scraped section data from a JSON file in the scrape directory.
 * @returns The parsed data from the JSON file
 */
export async function scrapeReadJson<Ret>(
  /** Names the file to read. */
  section: ResumeSection
): Promise<Ret> {
  const filepath = upath.join(SCRAPE_PATH, `${section}-scraped.json`)
  return (await fs.pathExists(filepath)) ? ((await fs.readJson(filepath)) as Ret) : ([] as unknown as Ret)
}
