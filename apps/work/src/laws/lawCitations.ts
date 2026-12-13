/**
 * Citations of laws: which laws a text cites, and which citations name a law that does not exist or was repealed. A
 * test runs it over the tracked files (../tests/lawBook.test.ts), the gathering over the papers of the open pieces.
 */
import type { Law } from './Law'

/**
 * The numbers of the laws `text` cites, each once, in the order met: /\bLAW-(\d+)\b/.
 *
 * @public For lawCitations.test.ts, now an `it.todo` (body in 5720df5b). Take the tag out when that test is back.
 */
export function citedLaws(text: string): number[] {
  const numbers = [...text.matchAll(/\bLAW-(\d+)\b/g)].map((match) => {
    return Number(match[1])
  })
  return [...new Set(numbers)]
}

/**
 * A sentence that speaks about a law's number rather than leaning on it: it says that no such law exists (an example of
 * a citation that would be stale). Kept simple: the words "no such law", "not a law", or "does not exist" and its kin
 * in the same sentence.
 */
const SAYS_NO_SUCH_LAW =
  /\bno such law\b|\bnot a (?:real )?law\b|\b(?:does|do|did) not exist\b|\b(?:doesn't|don't|didn't) exist\b|\bnon-?existent\b/i

/**
 * One line per line of a paper (a piece of work's folder) that cites a law that does not exist or
 * was repealed, `file:line:`. A sentence that says no such law exists only speaks of the number and is passed over; a
 * paper's paragraph is one line, so the words count only in the citation's own sentence. A false alarm now and then is
 * better than a missed stale citation, so nothing else is passed over.
 */
export function paperCitationProblems(
  files: readonly { file: string; text: string }[],
  laws: readonly Law[]
): string[] {
  return files.flatMap(({ file, text }) => {
    return text.split(/\r?\n/).flatMap((line, i) => {
      return [
        ...new Set(
          line.split(/(?<=[.!?;])\s+/).flatMap((sentence) => {
            return SAYS_NO_SUCH_LAW.test(sentence)
              ? []
              : citationProblems([{ file: `${file}:${i + 1}`, text: sentence }], laws)
          })
        ),
      ]
    })
  })
}

/**
 * One line per citation of a law that does not exist or was repealed.
 *
 * @public For lawCitations.test.ts, now an `it.todo` (body in 5720df5b). Take the tag out when that test is back.
 */
export function citationProblems(
  files: readonly { file: string; text: string }[],
  laws: readonly Law[]
): string[] {
  const byNumber = new Map(
    laws.map((law) => {
      return [law.number, law]
    })
  )
  return files.flatMap(({ file, text }) => {
    return citedLaws(text).flatMap((n) => {
      const law = byNumber.get(n)
      if (!law) {
        return [`${file}: LAW-${n} does not exist`]
      }
      if (law.repealed) {
        return [`${file}: LAW-${n} was repealed on ${law.repealed.on}: ${law.repealed.why}`]
      }
      return []
    })
  })
}
