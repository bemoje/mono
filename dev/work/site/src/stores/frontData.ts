import { fetchFront } from '../api/siteApi'
import { keptAnswer } from './shellData'

const frontAnswer = keptAnswer(fetchFront)

/** What the front page shows; none before the first answer. */
export const front = frontAnswer.answer
/** Asks the server for it again. */
export const refreshFront = frontAnswer.refresh
