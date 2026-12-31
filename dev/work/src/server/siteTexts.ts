import type { ReferenceTargets } from './markdownHtml'
import type { ListedPaper } from './paperReading'
import type { RunGit } from '../git/runGit'
import type { SiteAgentTexts } from './siteTypes'
import type { SiteFound } from './siteTypes'
import type { SiteHit } from './siteTypes'
import type { SitePaperText } from './siteTypes'
import type { SiteText } from './siteTypes'
import { readAgentMessages } from '../database/agentMessagesTable'
import { referenceTargetsOf } from './referenceTargets'
import { linesOutsideFences } from '../works/definitionLines'
import { markdownHtml } from './markdownHtml'
import { plainText } from './markdownHtml'
import { commitsByHandle } from '../works/commits'
import { commitsQuery } from '../works/commits'
import type { ReadingHow } from './keptReads'
import { awaitedAnswerOf } from '../git/gitQuery'
import { keptWorktreeFiles } from './keptReads'
import { refsStamp } from './stamps'
import { filesOfCommits } from '../works/commits'
import { isShownFile } from '../works/workFiles'
import { listedPapers } from './paperReading'
import { paperHtml } from './markdownHtml'
import path from 'node:path'
import { readAgentTexts } from '../database/agentTextsTable'
import { readLawBook } from '../laws/lawBookFile'
import { readPaper } from './paperReading'
import { readPaperFile } from '../works/paperJudging'
import type { ShownWeek } from '../works/shownWeek'
import type { WorkOrTask } from '../works/workOrTask'
import { shownWeek } from '../works/shownWeek'

const SEARCH_QUERY_MIN_LENGTH = 2
const SEARCH_QUERY_MAX_LENGTH = 200
const SEARCH_PAPERS_MAX = 100
const SEARCH_HITS_MAX = 30
const HIT_LINE_MAX_LENGTH = 160
// How much of a long line is kept before the hit
const HIT_LINE_CONTEXT_BEFORE = 60
// The longest an agent's ID is taken to be
const AGENT_ID_MAX_LENGTH = 100

type How = { readonly run: RunGit; readonly now: number }

/** A paper's text, by the path a page lists it at, as text and as HTML. */
export function paperTextAndHtml(mainCheckout: string, asked: string, how: How): SitePaperText {
  const week = shownWeek(mainCheckout, how.now)
  const text = readPaper(mainCheckout, asked, {
    listed: listedPapers(mainCheckout, [...week.works, ...week.tasks], how.run),
    run: how.run,
  })
  return { path: asked, text, html: paperHtml(path.basename(asked), text, targetsOfWeek(mainCheckout, week)) }
}

// What a text may name of this week
function targetsOfWeek(mainCheckout: string, week: ShownWeek): ReferenceTargets {
  const items = [...week.works, ...week.tasks]
  return referenceTargetsOf({ events: week.events, items, laws: readLawBook(mainCheckout).laws })
}

/**
 * An agent's brief, what the lead told it since and its report, by its ID.
 *
 * @throws When none is kept of an agent of that ID.
 */
export function agentTextsAndHtml(mainCheckout: string, id: string, how: How): SiteAgentTexts {
  const isShort = id.length <= AGENT_ID_MAX_LENGTH
  const kept = isShort ? readAgentTexts(mainCheckout, id) : undefined
  const messages = isShort ? readAgentMessages(mainCheckout, id) : []
  if (!kept && messages.length === 0) {
    throw new Error('no brief or report is kept of an agent of this ID')
  }
  const targets = targetsOfWeek(mainCheckout, shownWeek(mainCheckout, how.now))
  const asHtml = (text: string): SiteText => {
    return { text, html: markdownHtml(text, targets) }
  }
  return {
    id,
    ...(kept?.brief === undefined ? {} : { brief: asHtml(kept.brief) }),
    told: messages.map((message) => {
      return { ...asHtml(message.text), at: message.at }
    }),
    ...(kept?.report === undefined ? {} : { report: asHtml(kept.report) }),
  }
}

/**
 * Where the phrase of `query` is: in the papers of the newest works and tasks
 * first, then in the paths of changed files. The search is bounded: the phrase
 * is plain text (no pattern is built of it) of a limited length, and only so
 * many papers are read, each by the rule the site serves it by, and so many hits
 * given, each line cut short.
 */
export async function searchPapersAndChangedFiles(
  mainCheckout: string,
  query: string,
  how: ReadingHow & { readonly now: number }
): Promise<SiteFound> {
  const phrase = checkedSearchPhrase(query)
  const week = shownWeek(mainCheckout, how.now)
  const listed = listedPapers(mainCheckout, [...week.works, ...week.tasks].reverse(), how.run)
  const hits: SiteHit[] = []
  for (const paper of listed.slice(0, SEARCH_PAPERS_MAX)) {
    const read = readPaperFile(mainCheckout, paper.path, { directory: paper.directory, run: how.run })
    hits.push(...('text' in read ? hitsInPaper(paper, read.text, phrase) : []))
    if (hits.length > SEARCH_HITS_MAX) {
      return { hits: hits.slice(0, SEARCH_HITS_MAX), more: true }
    }
  }
  const files = (await changedFilesOfWeek(mainCheckout, week, how)).filter((file) => {
    return file.path.toLowerCase().includes(phrase)
  })
  hits.push(...files)
  return {
    hits: hits.slice(0, SEARCH_HITS_MAX),
    more: hits.length > SEARCH_HITS_MAX || listed.length > SEARCH_PAPERS_MAX,
  }
}

// The phrase searched for, as it is compared. Throws when it is too short or
// too long
function checkedSearchPhrase(query: string): string {
  const phrase = query.trim().toLowerCase()
  if (phrase.length < SEARCH_QUERY_MIN_LENGTH || phrase.length > SEARCH_QUERY_MAX_LENGTH) {
    throw new Error(
      `the words searched for are ${SEARCH_QUERY_MIN_LENGTH} to ${SEARCH_QUERY_MAX_LENGTH} characters`
    )
  }
  return phrase
}

// The lines of a paper the phrase is in
function hitsInPaper(paper: ListedPaper, text: string, phrase: string): SiteHit[] {
  const lines = text.split(/\r?\n/)
  // One more than is given says that there are more
  const found = [...lines.entries()]
    .filter(([, line]) => {
      return line.toLowerCase().includes(phrase)
    })
    .slice(0, SEARCH_HITS_MAX + 1)
  if (found.length === 0) {
    return []
  }
  const marked = markdownLinesOf(paper, text)
  return found.map(([index, line]) => {
    const shown = marked.has(index) ? shownLineOf(line, phrase) : line
    const at = shown.toLowerCase().indexOf(phrase)
    return { path: paper.path, ...ownerOfHit(paper), line: { n: index + 1, text: cutAround(shown, at) } }
  })
}

// The indexes of the lines whose marks are Markdown's: those of code are not
function markdownLinesOf(paper: ListedPaper, text: string): ReadonlySet<number> {
  const isMarkdown = paper.path.toLowerCase().endsWith('.md')
  return new Set(
    (isMarkdown ? linesOutsideFences(text) : []).map(({ index }) => {
      return index
    })
  )
}

// Without its marks, unless the phrase is in them
function shownLineOf(line: string, phrase: string): string {
  const plain = plainText(line.trim())
  return plain.toLowerCase().includes(phrase) ? plain : line
}

// The field of a hit that names the work or the task it is of
function ownerOfHit(of: {
  readonly kind: WorkOrTask['kind']
  readonly handle: string
}): Pick<SiteHit, 'work' | 'task'> {
  return of.kind === 'work' ? { work: of.handle } : { task: of.handle }
}

// A line cut to the length a hit shows, around the hit at `at`
function cutAround(line: string, at: number): string {
  if (line.length <= HIT_LINE_MAX_LENGTH) {
    return line
  }
  const start = Math.max(0, Math.min(at - HIT_LINE_CONTEXT_BEFORE, line.length - HIT_LINE_MAX_LENGTH))
  const cut = line.slice(start, start + HIT_LINE_MAX_LENGTH)
  return `${start > 0 ? '...' : ''}${cut}${start + HIT_LINE_MAX_LENGTH < line.length ? '...' : ''}`
}

// The files each work and task changed, each once with it: of an open work from
// its worktree, else from its commits
async function changedFilesOfWeek(mainCheckout: string, week: ShownWeek, how: ReadingHow): Promise<SiteHit[]> {
  const items = [...week.works, ...week.tasks]
  const stamp = `${week.events.length} ${week.events.at(-1)?.id ?? ''}\n${refsStamp(mainCheckout)}`
  const commits = await how.memory.recall('commits of the week', stamp, async () => {
    return commitsByHandle(await awaitedAnswerOf(commitsQuery(items), mainCheckout, how.readGit))
  })
  const ofItems = await Promise.all(
    items.map(async (item) => {
      const inWorktree = (await keptWorktreeFiles(mainCheckout, item, how))?.map((file) => {
        return file.path
      })
      const files = inWorktree ?? filesOfCommits(commits.get(item.handle) ?? []).filter(isShownFile)
      return files.map((file) => {
        return { path: file, ...ownerOfHit(item) }
      })
    })
  )
  return ofItems.flat()
}
