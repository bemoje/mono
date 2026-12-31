import { fetchLaws } from '../api/siteApi'
import { keptAnswer } from './shellData'

const lawsAnswer = keptAnswer(fetchLaws)

/** The law book with what is open about it; none before the first answer. */
export const lawBook = lawsAnswer.answer
/** Asks the server for it again. */
export const refreshLaws = lawsAnswer.refresh
