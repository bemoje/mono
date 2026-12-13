/** A piece of work as its row on Now: what it is, its papers and agents; its tasks and commits; what happened. */
import type { AgentStatus } from '../statusGather'
import type { AttentionItem } from '../statusAttention'
import { FEW } from './rowValues'
import { NO_PART } from './rowValues'
import type { PieceStatus } from '../statusGather'
import type { RowPart } from './rowValues'
import type { State } from './rowValues'
import type { StatusDialog } from '../../page/statusPage'
import type { StatusLine } from '../../page/statusPage'
import type { StatusPaper } from '../../page/statusPage'
import type { StatusRow } from '../../page/statusPage'
import type { StatusValue } from '../../page/statusPage'
import type { TaskCommit } from '../../pieces/taskState'
import type { TaskRow } from '../../pieces/taskState'
import { WHO_RECORDED } from './rowValues'
import type { WorkEvent } from '../../events/workEvents'
import { designAndPlanOf } from '../../pieces/pieceFiles'
import { eventKind } from './eventWords'
import { eventText } from './eventWords'
import { line } from './rowValues'
import { plural } from './rowValues'
import { shortName } from './rowValues'
import { sumOfNewest } from './rowValues'
import { text } from './rowValues'

/** A list this short is shown whole. */
const SHORT = 8

/** The most agents that have reported a piece's row lists by name. */
const FEW_AGENTS = 3

/** The most files of a task its line names. */
const FEW_FILES = 6

/** A paper's name without the time it begins with, and that time. */
function paperName(name: string): { plain: string; at?: string } {
  const [, stamp, plain] = /^(\d{12,})-(.+)$/.exec(name) ?? []
  const at = new Date(Number(stamp))
  const isStamped = plain !== undefined && !Number.isNaN(at.getTime())
  return isStamped ? { plain, at: at.toISOString() } : { plain: name }
}

function stateOfPiece(status: PieceStatus): State {
  const { closed } = status.piece
  if (closed) {
    return closed.outcome === 'done' ? { word: 'done', tone: 'done' } : { word: 'given up', tone: 'idle' }
  }
  const isAgentAtWork = status.agents.some((agent) => {
    return !agent.reported
  })
  if (isAgentAtWork) {
    return { word: 'running', tone: 'run' }
  }
  return { word: status.agents.length > 0 ? 'reported' : 'open', tone: 'open' }
}

/** What a piece is: its names, when it was opened and closed, and where it stands in the order. */
function aboutLines(status: PieceStatus, order: number | undefined): StatusLine[] {
  const { piece } = status
  const { closed } = piece
  return [
    line('Handle', [{ code: piece.handle }]),
    line('Folder', [{ folder: piece.folder }]),
    line('Opened', [{ time: piece.openedAt }]),
    ...(closed
      ? [line('Closed', [...text(closed.outcome === 'done' ? 'done' : 'given up'), { time: closed.at }])]
      : []),
    ...(order === undefined ? [] : [line('In the order', text(`number ${order + 1}`))]),
  ]
}

/** What waits on Claude for a piece, as a section of its row; none when nothing does. */
function attentionPart(asked: readonly AttentionItem[]): RowPart {
  if (asked.length === 0) {
    return NO_PART
  }
  const lines = asked.map((item) => {
    return line(item.who === 'lead' ? WHO_RECORDED.lead : item.who, [{ md: item.say }])
  })
  return { sections: [{ label: 'Waiting on Claude', lines }], dialogs: [] }
}

/** A piece's papers: the newest few as lines, each opening in a dialog, and a dialog of them all. */
function papersPart(status: PieceStatus): RowPart {
  const { piece, papers } = status
  const paperLine = (paper: StatusPaper): StatusLine => {
    const { plain, at } = paperName(paper.name)
    return {
      key: at ? [{ time: at, as: 'short' }] : [],
      value: [
        { dialog: `paper:${paper.path}`, label: plain },
        { file: paper.path, label: 'open in VS Code' },
      ],
    }
  }
  const paperDialogs = papers.map((paper): StatusDialog => {
    return {
      id: `paper:${paper.path}`,
      kind: 'paper',
      title: paperName(paper.name).plain,
      sum: `${piece.handle}: ${piece.title}`,
      paper,
    }
  })
  if (papers.length === 0) {
    return NO_PART
  }
  return {
    sections: [
      {
        label: 'Papers',
        sum: sumOfNewest(papers.length),
        lines: papers.slice(0, FEW).map(paperLine),
        ...(papers.length > FEW ? { more: `All ${papers.length} papers`, dialog: 'papers' } : {}),
      },
    ],
    dialogs: [
      ...paperDialogs,
      {
        id: 'papers',
        kind: 'lines',
        title: 'Papers',
        sum: `${piece.handle}: its design, its plan and every file of its folder`,
        groups: [{ lines: papers.map(paperLine) }],
      },
    ],
  }
}

/** The lines of an agent at work: how long, its last sign of life, what it is doing, its files. */
function atWorkLines(agent: AgentStatus): StatusLine[] {
  return [
    line(agent.role, [
      ...text('at work for'),
      { time: agent.joinedAt, as: 'age' },
      { live: 'sign', agent: agent.id },
    ]),
    { key: [], value: [{ live: 'now', agent: agent.id }] },
    { key: [], value: [{ live: 'files', agent: agent.id }] },
  ]
}

/** The line of an agent that has reported: when, and a button to its report. */
function reportedLine(agent: AgentStatus): StatusLine {
  return line(agent.role, [
    ...text('reported'),
    ...(agent.reportedAt ? [{ time: agent.reportedAt, as: 'short' } as const] : []),
    ...(agent.did ? [{ dialog: `report:${agent.id}`, label: 'its report' } as const] : []),
  ])
}

/** A piece's agents: those at work, those that reported with their reports, and a dialog of them all. */
function agentsPart(status: PieceStatus): RowPart {
  const { piece, agents } = status
  if (agents.length === 0) {
    return NO_PART
  }
  const atWork = agents.filter((agent) => {
    return !agent.reported
  })
  const reported = agents.filter((agent) => {
    return agent.reported
  })
  const reportDialogs = reported.flatMap((agent): StatusDialog[] => {
    if (!agent.did) {
      return []
    }
    return [
      {
        id: `report:${agent.id}`,
        kind: 'paper',
        title: `The report of the ${agent.role}`,
        sum: `${piece.handle}, the first 500 characters of its last message`,
        paper: { name: `report of ${agent.role}.md`, path: '', text: agent.did },
      },
    ]
  })
  const isFew = reported.length <= FEW_AGENTS
  const allAgents: StatusDialog = {
    id: 'agents',
    kind: 'lines',
    title: 'Agents',
    sum: `${piece.handle}: ${agents.length}`,
    groups: [
      {
        lines: agents.map((agent) => {
          return line(agent.role, [
            ...text(agent.reported ? 'reported' : 'at work since'),
            { time: agent.reportedAt ?? agent.joinedAt, as: 'short' },
            ...(agent.what ? [{ dim: agent.what }] : []),
            { code: agent.id },
          ])
        }),
      },
    ],
  }
  return {
    sections: [
      {
        label: 'Agents',
        sum: `${agents.length}${atWork.length > 0 ? `, ${atWork.length} at work` : ', all reported'}`,
        lines: [
          ...atWork.flatMap(atWorkLines),
          ...(isFew ? reported.map(reportedLine) : [line(`${reported.length} others`, text('all reported'))]),
        ],
        ...(isFew ? {} : { more: `All ${agents.length} agents`, dialog: 'agents' }),
      },
    ],
    dialogs: [...reportDialogs, allAgents],
  }
}

/** The files a piece's commits changed, and those its agents at work are changing, as a button to their dialog. */
function filesPart(status: PieceStatus): RowPart {
  const { piece, agents, files } = status
  const dialog: StatusDialog = {
    id: 'files',
    kind: 'files',
    title: 'Files changed',
    sum: `${piece.handle}: ${piece.title}`,
    agents: agents.map((agent) => {
      return agent.id
    }),
    committed: files,
  }
  const isAgentAtWork = agents.some((agent) => {
    return !agent.reported
  })
  if (files.length === 0 && !isAgentAtWork) {
    return { sections: [], dialogs: [dialog] }
  }
  const button: StatusValue = { dialog: 'files', label: `${plural(files.length, 'file')} in its commits` }
  return { sections: [{ lines: [{ key: text('Files'), value: [button] }] }], dialogs: [dialog] }
}

const STATE_OF_TASK: Readonly<Record<TaskRow['state'], StatusValue>> = {
  now: { state: 'now', tone: 'run' },
  done: { state: 'done', tone: 'done' },
  todo: { state: 'to do', tone: 'idle' },
}

/** "task 3", or "tasks 3 to 7": the first and the last of some tasks. At least one is given. */
function spanOfTasks(tasks: readonly TaskRow[]): string {
  const first = tasks[0]?.n
  const last = tasks.at(-1)?.n
  return tasks.length === 1 ? `task ${first}` : `tasks ${first} to ${last}`
}

/** The lines of a long list of tasks: the one in progress, then how many are to do and done. */
function summedTaskLines(tasks: Readonly<Record<TaskRow['state'], readonly TaskRow[]>>): StatusLine[] {
  const { now, todo, done } = tasks
  return [
    ...now.map(taskLine),
    ...(todo.length > 0 ? [line('', [STATE_OF_TASK.todo, { dim: `${spanOfTasks(todo)} (${todo.length})` }])] : []),
    ...(done.length > 0 ? [line('', [STATE_OF_TASK.done, { dim: `${done.length} tasks` }])] : []),
  ]
}

function taskLine(task: TaskRow): StatusLine {
  return {
    key: [STATE_OF_TASK[task.state]],
    value: [
      ...text(`${task.n} ${task.title}`),
      ...(task.files.length > 0 ? [{ dim: plural(task.files.length, 'file') }] : []),
    ],
  }
}

/** A task with the files of its commits, the first few by name. */
function taskLineWithFiles(task: TaskRow): StatusLine {
  const beyond = task.files.length - FEW_FILES
  const files = `${task.files.slice(0, FEW_FILES).join(', ')}${beyond > 0 ? `, and ${beyond} more` : ''}`
  return {
    key: text(String(task.n)),
    value: [...text(task.title), ...(task.files.length > 0 ? [{ dim: files }] : [])],
  }
}

/** The tasks of a piece's plan: all of a short list, a summary of a long one, and a dialog of them by state. */
function tasksPart(status: PieceStatus): RowPart {
  const { piece, tasks } = status
  if (tasks.length === 0) {
    return NO_PART
  }
  const ofState = (state: TaskRow['state']) => {
    return tasks.filter((task) => {
      return task.state === state
    })
  }
  const byState = { now: ofState('now'), todo: ofState('todo'), done: ofState('done') }
  const { now, todo, done } = byState
  const isShort = tasks.length <= SHORT
  const sum = `${done.length} of ${tasks.length} done${now.length > 0 ? `, ${now.length} now` : ''}`
  const groups = [
    { label: 'Now', lines: now.map(taskLineWithFiles) },
    { label: 'To do', lines: todo.map(taskLineWithFiles) },
    { label: 'Done', lines: done.map(taskLineWithFiles) },
  ].filter((group) => {
    return group.lines.length > 0
  })
  return {
    sections: [
      {
        label: 'Tasks',
        sum: `${sum}${isShort ? '' : `, ${todo.length} to do`}`,
        lines: isShort ? tasks.map(taskLine) : summedTaskLines(byState),
        ...(isShort ? {} : { more: `All ${tasks.length} tasks`, dialog: 'tasks' }),
      },
    ],
    dialogs: [
      {
        id: 'tasks',
        kind: 'lines',
        title: 'Tasks',
        sum: `${piece.handle}: ${done.length} of ${tasks.length} done`,
        groups,
      },
    ],
  }
}

function commitLine(commit: TaskCommit): StatusLine {
  return {
    key: commit.at ? [{ time: commit.at, as: 'short' }] : [],
    value: [
      { commit: commit.sha },
      ...text(commit.subject),
      ...(typeof commit.task === 'number' ? [{ dim: `task ${commit.task}` }] : []),
    ],
  }
}

/** The commits that name a piece: the newest few, and a dialog of them all. */
function commitsPart(status: PieceStatus): RowPart {
  const { piece, commits } = status
  if (commits.length === 0) {
    return NO_PART
  }
  return {
    sections: [
      {
        label: 'Commits',
        sum: sumOfNewest(commits.length),
        lines: commits.slice(0, FEW).map(commitLine),
        ...(commits.length > FEW ? { more: `All ${commits.length} commits`, dialog: 'commits' } : {}),
      },
    ],
    dialogs: [
      {
        id: 'commits',
        kind: 'lines',
        title: 'Commits',
        sum: `${piece.handle}: ${commits.length}, newest first`,
        groups: [{ lines: commits.map(commitLine) }],
      },
    ],
  }
}

function eventLine(event: WorkEvent): StatusLine {
  return {
    key: [{ time: event.at, as: 'short' }],
    value: [{ dim: eventKind(event) }, { md: eventText(event) }],
  }
}

/** What happened in a piece: its newest events, and a dialog of them all. */
function eventsPart(status: PieceStatus, newestFirst: readonly WorkEvent[]): RowPart {
  if (newestFirst.length === 0) {
    return NO_PART
  }
  return {
    sections: [
      {
        label: 'Events',
        sum: sumOfNewest(newestFirst.length),
        lines: newestFirst.slice(0, FEW).map(eventLine),
        ...(newestFirst.length > FEW ? { more: `All ${newestFirst.length} events`, dialog: 'events' } : {}),
      },
    ],
    dialogs: [
      {
        id: 'events',
        kind: 'lines',
        title: 'Events',
        sum: `${status.piece.handle}: ${newestFirst.length}, newest first`,
        groups: [{ lines: newestFirst.map(eventLine) }],
      },
    ],
  }
}

/** "2 builders, reviewer reported": the agents that reported, counted by role. Nothing when none did. */
function reportedRoles(reported: readonly AgentStatus[]): string {
  if (reported.length === 0) {
    return ''
  }
  const countOfRole = new Map<string, number>()
  for (const agent of reported) {
    countOfRole.set(agent.role, (countOfRole.get(agent.role) ?? 0) + 1)
  }
  const roles = [...countOfRole].map(([role, count]) => {
    return count > 1 ? `${count} ${role}s` : role
  })
  return `${roles.join(', ')} reported`
}

/** Who is on a piece: its agents at work, else Claude when something of it waits on Claude, else who reported. */
function whoIsOnIt(status: PieceStatus, isAskedOfClaude: boolean): StatusValue[] {
  const atWork = status.agents.filter((agent) => {
    return !agent.reported
  })
  if (atWork.length > 0) {
    return atWork.flatMap((agent, i) => {
      return [
        ...text(`${i > 0 ? ', ' : ''}${agent.role} at work`),
        { time: agent.joinedAt, as: 'age' } as const,
        { live: 'count', agent: agent.id } as const,
      ]
    })
  }
  if (isAskedOfClaude) {
    return text(WHO_RECORDED.lead)
  }
  const reported = status.agents.filter((agent) => {
    return agent.reported
  })
  return text(reportedRoles(reported))
}

/** The group of Now a piece is in. */
function groupOfPiece(status: PieceStatus, isAskedOfClaude: boolean): string {
  if (status.piece.closed) {
    return 'finished'
  }
  const isAgentAtWork = status.agents.some((agent) => {
    return !agent.reported
  })
  if (isAgentAtWork) {
    return 'running'
  }
  return isAskedOfClaude ? 'claude' : 'idle'
}

type PieceRowContext = {
  readonly events: readonly WorkEvent[]
  /** What waits on Claude for the piece. */
  readonly asked: readonly AttentionItem[]
  /** Where the piece stands in the order, from 0; none when the order does not name it. */
  readonly order: number | undefined
}

/** A piece of work as its row on Now, with everything about it. */
export function pieceRow(status: PieceStatus, context: PieceRowContext): StatusRow {
  const { piece } = status
  const { closed } = piece
  const newestFirst = context.events
    .filter((event) => {
      return event.work === piece.handle
    })
    .reverse()
  const first = [attentionPart(context.asked), papersPart(status), agentsPart(status), filesPart(status)]
  const second = [tasksPart(status), commitsPart(status)]
  const third = [eventsPart(status, newestFirst)]
  const sectionsOf = (parts: readonly RowPart[]) => {
    return parts.flatMap((part) => {
      return part.sections
    })
  }
  const done = status.tasks.filter((task) => {
    return task.state === 'done'
  })
  const atWork = status.agents.flatMap((agent) => {
    return agent.reported ? [] : [agent.id]
  })
  const isAskedOfClaude = context.asked.length > 0
  const { design, plan } = designAndPlanOf(
    piece,
    status.papers.map((paper) => {
      return paper.path
    })
  )
  return {
    tab: 'now',
    id: piece.handle,
    was: [shortName(piece.handle), `#${piece.number}`],
    group: groupOfPiece(status, isAskedOfClaude),
    state: stateOfPiece(status),
    filter: closed ? 'done' : 'open',
    ...(closed ? {} : { count: 1 }),
    title: piece.title,
    cells: {
      name: text(shortName(piece.handle)),
      ...(design ? { design: [{ file: design, label: 'design' }] } : {}),
      ...(plan ? { plan: [{ file: plan, label: 'plan' }] } : {}),
      who: whoIsOnIt(status, isAskedOfClaude),
      ...(status.tasks.length > 0 ? { tasks: text(`${done.length} of ${status.tasks.length}`) } : {}),
    },
    newsAt: status.newsAt,
    ...(atWork.length > 0 ? { atWork } : {}),
    ...(closed ? { endedAt: closed.at } : { acts: { close: piece.handle } }),
    blocks: [
      [{ lines: aboutLines(status, context.order) }, ...sectionsOf(first)],
      sectionsOf(second),
      sectionsOf(third),
    ].filter((sections) => {
      return sections.length > 0
    }),
    record: [],
    dialogs: [...first, ...second, ...third].flatMap((part) => {
      return part.dialogs
    }),
  }
}
