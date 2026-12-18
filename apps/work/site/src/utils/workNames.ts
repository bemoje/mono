/**
 * The names of a work as the site writes them: `w-12`, its name, which is also its place (`#/w-12`), made
 * of its number; read back from its place or from its handle (`w-12-search-index`). And a commit's short sha.
 */
import type { SiteFacts } from '../../../src/server/siteFacts'
import type { SiteWork } from '../../../src/server/siteFacts'
import { SHORT_SHA_LENGTH } from '../../../src/works/commits'

/** A work's name and place: `w-12`. */
export type WorkPlace = `w-${number}`

/** A work's place: `w-` and a number of at most six digits. */
const WORK_PLACE_PATTERN = /^w-[1-9]\d{0,5}$/
/** A work's name, or its handle: the name and the words of its title (as `src/works/workNames.ts` makes it). */
const NAME_OR_HANDLE_PATTERN = /^(w-[1-9]\d*)(?:-[a-z0-9]+)*$/

/** The place of the work of this number: `w-12`. */
export function placeOfWork(number: number): WorkPlace {
  return `w-${number}`
}

/** A work's name: `w-12`. */
export function workNameOf(work: Pick<SiteWork, 'number'>): WorkPlace {
  return placeOfWork(work.number)
}

/** Whether a place is a work's page. */
export function isWorkPlace(place: string): place is WorkPlace {
  return WORK_PLACE_PATTERN.test(place)
}

/** The work whose page a place is; none for another place, or a work the data lacks. */
export function workOfPlace(place: string, facts: SiteFacts): SiteWork | undefined {
  return facts.works.find((work) => {
    return workNameOf(work) === place
  })
}

/** The work of a handle; none for none, or a work the data lacks. */
export function workOfHandle(facts: SiteFacts, handle: string | undefined): SiteWork | undefined {
  return facts.works.find((work) => {
    return work.handle === handle
  })
}

/** `w-12` of a handle such as `w-12-search-index`, or of `w-12` itself; none for what is neither. */
export function shortWorkName(handle: string | undefined): WorkPlace | '' {
  // The cast holds because the pattern's group is `w-` and a number
  return (NAME_OR_HANDLE_PATTERN.exec(handle ?? '')?.[1] ?? '') as WorkPlace | ''
}

/** A commit's hash as the site writes it. */
export function shortSha(sha: string): string {
  return sha.slice(0, SHORT_SHA_LENGTH)
}
