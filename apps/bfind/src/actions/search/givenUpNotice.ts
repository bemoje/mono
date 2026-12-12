import { countOf } from '../../util/countOf'

/** What tells of the files that the search of the contents gave up, as a regex took too long in them. */
export function givenUpNotice(tooSlow: number): string {
  return `${countOf(tooSlow, 'file')} skipped: a regex took too long in ${tooSlow === 1 ? 'it' : 'them'}`
}
