import type { EventField } from '../events/eventFields'
import type { Law } from '../laws/lawBook'
import type { Situation } from '../laws/lawBook'
import type { Settlement } from '../events/settlement'
import type { WrittenEvent } from '../events/writtenEvent'

/**
 * A text as written, and as HTML made of its Markdown with raw HTML off, what it names made links. The HTML of a title
 * or an option is inline and has no link; any other text of one paragraph is without its `<p>`, else it is blocks.
 */
export type SiteText = { readonly text: string; readonly html: string }

/** A thing named, and its address on the site; no address when it has no page. */
export type SiteLink = { readonly name: string; readonly title?: SiteText; readonly address?: string }

export type SiteStep = {
  readonly what: string
  readonly since: string
  readonly dot: 'blue' | 'yellow' | 'red'
}

/** A gate that runs, or that failed with no run in its checkout since. */
export type SiteGate = {
  /** What `GET /api/gate` asks by. */
  readonly run: number
  readonly gate: 'precommit' | 'prepush' | 'prepublish'
  readonly outcome: 'running' | 'failed'
  readonly startedAt: string
  readonly endedAt?: string
}

/** An agent that runs. */
export type SiteRunningAgent = {
  readonly id: string
  readonly model?: string
  /** What it was sent to do. */
  readonly what?: string
  readonly joinedAt: string
  /** Since its last sign, when none is recorded. */
  readonly step: SiteStep
  /** `gate w-55`, `answer Q12`. */
  readonly wait?: { readonly on: string; readonly since: string }
  readonly gate?: SiteGate
}

export type SiteQuestion = {
  readonly id: string
  /** Its number, as the owner names it. */
  readonly name: string
  readonly question: SiteText
  readonly why?: SiteText
  readonly isAction: boolean
  /** The steps of an action, shown as they are. */
  readonly how?: string
  /** The recommended first. */
  readonly options: readonly { readonly say: string; readonly means: SiteText; readonly isPick: boolean }[]
  readonly holdsUp?: SiteText
  readonly holdsUpSubtask?: number
  readonly askedAt: string
  readonly rewordedAt?: string
  readonly work?: SiteLink
  readonly settled?: {
    readonly at: string
    readonly by: 'hook' | 'lead' | 'agent' | 'owner'
    readonly how: string
    readonly answer?: SiteText
  }
}

export type SiteLeftOpen = {
  readonly id: string
  readonly kind: 'deferred' | 'blocked' | 'found'
  readonly text: SiteText
  /** Until when, of a deferred; where, of a found. */
  readonly note?: string
  readonly at: string
  readonly work?: SiteLink
  readonly startAskedAt?: string
  /** The works opened from it. */
  readonly startedAs: readonly SiteLink[]
  /** Only on the page of a work: the front page has the open ones. */
  readonly settled?: { readonly at: string; readonly how: string }
}

/** A note or a decision. */
export type SiteSaid = {
  readonly id: string
  readonly at: string
  readonly by: 'hook' | 'lead' | 'agent' | 'owner'
} & (
  | { readonly kind: 'note'; readonly text: SiteText }
  | {
      readonly kind: 'decision'
      readonly who: 'owner' | 'lead'
      readonly what: SiteText
      readonly why: SiteText
    }
)

export type SitePullRequest = {
  readonly number: number
  readonly url: string
  readonly state: 'draft' | 'open' | 'merged' | 'closed'
}

/** Where a work, a task, a queued item or a spec is. */
export type SiteIsAt =
  | { readonly at: 'plan' }
  | {
      readonly at: 'subtask'
      readonly n: number
      readonly of: number
      readonly kind: string
      readonly title: SiteText
    }
  /** All is done but the gate that the landing runs, and the landing. */
  | { readonly at: 'landing' }
  | { readonly at: 'no-definition'; readonly problems: readonly string[] }
  | {
      readonly at: 'hold'
      readonly until: string
      readonly isDue: boolean
      readonly startAskedAt?: string
    }
  | {
      readonly at: 'queue'
      readonly start: string
      readonly startAskedAt?: string
      readonly startedAt?: string
    }
  | { readonly at: 'spec' }
  /** An open task of before. */
  | { readonly at: 'task' }
  | {
      readonly at: 'end'
      readonly outcome: 'done' | 'given-up'
      readonly closedAt: string
      /** The commit it landed as. */
      readonly landedAs?: string
    }

export type SiteWorkRow = {
  readonly kind: 'work' | 'task' | 'queued' | 'spec'
  /** `w-57`, `t-3`, `b-2`; the path of a spec. */
  readonly name: string
  /** What `POST /api/hold` and `/api/start` take; none of a spec. */
  readonly handle?: string
  readonly title: SiteText
  readonly group: 'running' | 'next' | 'done'
  readonly isAt: SiteIsAt
  /** The open questions of it. */
  readonly waitsOn: readonly string[]
  readonly isBlocked: boolean
  readonly agentCount: number
  readonly fileCount: number
  readonly branch?: string
  readonly pullRequest?: SitePullRequest
  /** The newest of its events, its commits and its agents' signs of life. */
  readonly changedAt: string
  /** Only when no agent of it has it. */
  readonly gate?: SiteGate
}

/** With no work it is a lookup. */
export type SiteFrontAgent = SiteRunningAgent & {
  /** Its address goes to its subtask when it has one. */
  readonly work?: SiteLink
  /** Its subtask's title, else its role. */
  readonly doing?: SiteText
}

export type SiteLawMatter = {
  readonly id: string
  readonly at: string
  /** `LAW-3`; none of a law that is new. */
  readonly law?: SiteLink
} & (
  | {
      readonly kind: 'proposal'
      /** Its number: answered by it, with yes or no. */
      readonly name: string
      readonly change: 'new' | 'change' | 'repeal'
      readonly text: SiteText
      readonly reason: SiteText
    }
  | { readonly kind: 'doubt'; readonly missing: SiteText }
  | { readonly kind: 'breach'; readonly what: SiteText; readonly done: SiteText }
)

/** `GET /api/front`. */
export type SiteFront = {
  readonly madeAt: string
  /** What holds work up first, then the oldest first. */
  readonly questions: readonly SiteQuestion[]
  /** In the order shown, all that was done today among them. */
  readonly works: readonly SiteWorkRow[]
  /** Those of works first, in the order of their rows, then the lookups. */
  readonly agents: readonly SiteFrontAgent[]
  /** How long a step lasts before its dot turns. */
  readonly stepBounds: { readonly yellowAfterMinutes: number; readonly redAfterMinutes: number }
  readonly notPushed: {
    /** The commit the local dev is at. */
    readonly head: string
    readonly count: number
    /** The newest 20. */
    readonly commits: readonly { readonly sha: string; readonly subject: string }[]
    /** Whether there is a dev of the origin to compare with. */
    readonly isKnown: boolean
  }
  /** Of the main checkout. */
  readonly gates: readonly SiteGate[]
  /** The oldest first. */
  readonly leftOpen: readonly SiteLeftOpen[]
  /** Of no work: the newest 100, and how many there are. */
  readonly said: { readonly notes: number; readonly decisions: number; readonly newest: readonly SiteSaid[] }
  readonly laws: readonly SiteLawMatter[]
}

/** An agent of the work, running or not. */
export type SiteWorkAgent = {
  readonly id: string
  readonly role: string
  readonly model?: string
  readonly state: 'running' | 'reported' | 'ended'
  readonly joinedAt: string
  readonly reportedAt?: string
  /** While it runs. */
  readonly now?: SiteRunningAgent
  /** The two steps before, the newest first; while it runs. */
  readonly before: readonly { readonly what: string; readonly at: string }[]
  /** `GET /api/agent` gives them. */
  readonly hasBrief: boolean
  readonly hasReport: boolean
  readonly toldCount: number
}

export type SiteCommit = {
  readonly sha: string
  readonly subject: string
  readonly at: string
  /** On GitHub, once a branch of the origin has it. */
  readonly url?: string
}

export type SiteSubtask = {
  readonly n: number
  readonly kind: string
  readonly title: SiteText
  readonly model?: string
  readonly state: 'done' | 'now' | 'todo'
  readonly doneAt?: string
  /** Why it was marked done with no commit. */
  readonly doneWhy?: SiteText
  /** The newest first. */
  readonly commits: readonly SiteCommit[]
  /** The open questions that hold it up. */
  readonly waitsOn: readonly string[]
  /** The newest first. */
  readonly agents: readonly SiteWorkAgent[]
  /** Of a gate subtask that runs with no agent. */
  readonly gate?: SiteGate
}

export type SiteFile = {
  readonly path: string
  readonly state: 'added' | 'changed' | 'deleted'
  readonly plus: number
  readonly minus: number
  readonly isCommitted: boolean
}

export type SitePaper = {
  /** From the directory of the work, with `/`. */
  readonly name: string
  /** What `GET /api/paper` takes. */
  readonly path: string
  readonly kind: 'spec' | 'plan' | 'design' | 'other'
  readonly bytes?: number
  /** Why its text is not given. */
  readonly unreadable?: string
}

export type SiteWorkPage = Omit<SiteWorkRow, 'kind' | 'group' | 'handle'> & {
  readonly kind: 'work' | 'task'
  readonly handle: string
  readonly madeAt: string
  readonly openedAt: string
  /** What it is blocked on, each. */
  readonly blockedOn: readonly SiteText[]
  /** None of a task, and of a work with no spec. */
  readonly spec?: { readonly html: string; readonly isWhole: boolean; readonly paper: string }
  /** From the main checkout; only while it is there. */
  readonly worktree?: string
  /** Every commit of it, the newest first. */
  readonly commits: readonly SiteCommit[]
  readonly cameFrom?: SiteLink
  readonly ledTo: readonly SiteLink[]
  /** The open first, then the newest first. */
  readonly questions: readonly SiteQuestion[]
  readonly subtasks: readonly SiteSubtask[]
  /** Those of no subtask; all of a task's. */
  readonly otherAgents: readonly SiteWorkAgent[]
  /** By path. */
  readonly files: readonly SiteFile[]
  /** The newest first. The page puts the answered questions among them by time. */
  readonly said: readonly SiteSaid[]
  readonly leftOpen: readonly SiteLeftOpen[]
  /** Spec, plan and design first, then the newest first. */
  readonly papers: readonly SitePaper[]
}

/** `GET /api/work?name=`. */
export type SiteWorkAnswer = { readonly isFound: false } | { readonly isFound: true; readonly work: SiteWorkPage }

/** A field of a type of event the owner records: the form for it is drawn from it. */
export type SiteEventField = EventField

export type SiteEventOf<Type extends WrittenEvent['type']> = Extract<WrittenEvent, { readonly type: Type }>

/** A law of the book, standing or repealed, with what is open about it. */
export type SiteLaw = Law & {
  readonly open: readonly (SiteEventOf<'law-doubted'> | SiteEventOf<'law-broken'> | SiteEventOf<'law-proposal'>)[]
}

/** What settled a thing: when, who, how, and the answer when there was one. */
export type SiteSettlement = Settlement

/** The body of a 409: a write refused because what it would settle is settled already, and by what. */
export type SiteSettlementRefusal = { readonly error: string; readonly settled: SiteSettlement }

/** Where `GET /api/find?q=` found the words: in a paper's line, or in the path of a file a work or task changed. */
export type SiteHit = {
  readonly path: string
  /** The work of the paper or the file. */
  readonly work?: string
  /** The task of the paper or the file. */
  readonly task?: string
  /** In a paper: the line's number, from 1, and the line, with no mark of its Markdown, cut around the hit. */
  readonly line?: { readonly n: number; readonly text: string }
}

/** `GET /api/find?q=`: the first hits, and whether there were more. */
export type SiteFound = { readonly hits: readonly SiteHit[]; readonly more: boolean }

/** `GET /api/paper?path=`: a paper, by its path. */
export type SitePaperText = SiteText & { readonly path: string }

/** `GET /api/shell`: what the top bar and the forms need, on every page. */
export type SiteShell = {
  readonly madeAt: string
  readonly repoName: string
  /** Open questions, law proposals, doubts and breaches. */
  readonly waitingCount: number
  readonly hasLawInDoubt: boolean
  /** The fields of each type the owner records on the site. */
  readonly eventFields: Readonly<Record<string, Readonly<Record<string, SiteEventField>>>>
}

/** `GET /api/laws`. */
export type SiteLaws = {
  readonly madeAt: string
  /** The HTML of each text of the book, and of what is open about a law, by the text. */
  readonly html: Readonly<Record<string, string>>
  readonly laws: readonly SiteLaw[]
  readonly situations: Readonly<Record<string, Situation>>
  /** Open and answered. */
  readonly proposals: readonly (SiteEventOf<'law-proposal'> & { readonly isOpen: boolean })[]
}

/** `GET /api/things`: what Search ranks, each text with no mark of its Markdown. */
export type SiteThings = {
  /** Within a kind, the newest first. */
  readonly things: readonly {
    /** An event is a note, a decision or something left open. */
    readonly kind: 'work' | 'task' | 'question' | 'law' | 'event'
    /** The short name of a work or a task, a number of a question or a law; the type of an event. */
    readonly name: string
    readonly text: string
    /** Its state in a word or two. */
    readonly note: string
    readonly isOpen: boolean
    /** `w-57`, of what is of a work. */
    readonly work?: string
    readonly address: string
  }[]
}

/** `GET /api/agent?id=`: an agent's brief, what the lead told it since and its whole report, those that are kept. */
export type SiteAgentTexts = {
  readonly id: string
  readonly brief?: SiteText
  /** What the lead told it since, the oldest first. */
  readonly told: readonly (SiteText & { readonly at: string })[]
  readonly report?: SiteText
}

/** `GET /api/gate?run=&point=`: the log of one run, from the point the last answer gave; its end the first time. */
export type SiteGateLog =
  /** It passed or was stopped, so its log is gone. */
  | { readonly isFound: false }
  | {
      readonly isFound: true
      readonly outcome: 'running' | 'failed'
      readonly text: string
      /** The text replaces what the page has. */
      readonly isAnew: boolean
      readonly point: string
    }
