import { isWorkOrTaskName } from './workNames'
import { shortWorkOrTaskName } from './workNames'

const QUESTION_NAME = /^Q\d+$/
// The places that are still there, each with a name of its own
const KEPT_PLACES: ReadonlySet<string> = new Set(['laws', 'reports'])
// Where a work or a task was once listed, or shown
const PLACES_OF_ITEMS: ReadonlySet<string> = new Set(['inbox', 'tasks', 'works', 'now'])
const FRONT = '#/'

/**
 * The address an old one has now, and a current one as it is. A link that names a work or a task opens its page, a
 * row of it with it, one that names a question the front page at it, and every other old one the front page.
 */
export function fromOldAddress(hash: string): string {
  const [first = '', ...rest] = hash.replace(/^#\/?/, '').split('/')
  if (KEPT_PLACES.has(first)) {
    return `#/${[first, ...rest].join('/')}`
  }
  if (isWorkOrTaskName(first) || QUESTION_NAME.test(first)) {
    return `#/${[first, ...rest].join('/')}`
  }
  const [name = '', ...row] = rest
  if (QUESTION_NAME.test(name)) {
    return `#/${name}`
  }
  const item = PLACES_OF_ITEMS.has(first) ? shortWorkOrTaskName(name) : ''
  return item ? `#/${[item, ...row].join('/')}` : FRONT
}
