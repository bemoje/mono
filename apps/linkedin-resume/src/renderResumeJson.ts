import { DIST_PATH } from './constants'
import type { Logger } from '@bemoje/node/Logger'
import type { Resume } from './types/Resume'
import type { ResumeEducation } from './types/Resume'
import type { ResumeLanguage } from './types/Resume'
import type { ResumeProfile } from './types/Resume'
import type { ResumeProject } from './types/Resume'
import type { ResumeRecommendation } from './types/Resume'
import type { ResumeSkill } from './types/Resume'
import type { ResumeWork } from './types/Resume'
import fs from 'fs-extra'
import { isWholeProfile } from './utils/isWholeProfile'
import { scrapeReadJson } from './linkedin/utils/scrapeReadJson'
import { toWholeUrl } from './utils/toWholeUrl'
import upath from 'upath'

export async function renderResumeJson(logger: Logger): Promise<void> {
  const profile = await scrapeReadJson<Partial<ResumeProfile>>('profile')
  if (!isWholeProfile(profile)) {
    throw new Error('Nothing to render: there is no scraped profile. Run linkedin-resume without --render.')
  }

  const education = await scrapeReadJson<ResumeEducation[]>('education')
  const work = await scrapeReadJson<ResumeWork[]>('experience')
  const projects = await scrapeReadJson<ResumeProject[]>('projects')
  const skills = await scrapeReadJson<ResumeSkill[]>('skills')
  const recommendations = await scrapeReadJson<ResumeRecommendation[]>('recommendations')
  const languages = await scrapeReadJson<ResumeLanguage[]>('languages')

  // the schema takes no empty URL
  const social = profile.social.flatMap((account) => {
    const url = toWholeUrl(account.url)
    return url ? [{ ...account, url }] : []
  })
  const basics = { ...profile, social }
  const resume: Resume = { basics, work, education, projects, languages, recommendations, skills }

  // render dist html resume
  const distResumeJsonPath = upath.joinSafe(DIST_PATH, 'resume.json')
  await fs.outputJson(distResumeJsonPath, resume, { spaces: 2 })
  logger.log(distResumeJsonPath)
}
