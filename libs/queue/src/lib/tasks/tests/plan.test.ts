import type { AnyTask } from '../../../../tools/tasks/task'
import type { NamedInvocation } from '../../../../tools/tasks/plan'
import type { Plan } from '../../../../tools/tasks/plan'
import type { PlannedInvocation } from '../../../../tools/tasks/plan'
import { bindCommandLineArguments } from '../../../../tools/tasks/task'
import { defineState } from '../../../../tools/tasks/defineState'
import { defineTask } from '../../../../tools/tasks/task'
/**
 * The plan and its run (tools/tasks/plan.ts, execute.ts, summary.ts): the walk, the refusals, the cycle named link by
 * link, the order, what the plan says and why, and a run in this process with its failures, conditions and hooks.
 */
import { describe } from 'vitest'
import { executePlan } from '../../../../tools/tasks/execute'
import { expect } from 'vitest'
import { findNonPlainValue } from '../../../../tools/tasks/plainData'
import { formatPlan } from '../../../../tools/tasks/plan'
import { formatSummary } from '../../../../tools/tasks/summary'
import { inProcessExecutor } from '../../../../tools/tasks/execute'
import { it } from 'vitest'
import { plainParser } from '../../../../tools/tasks/parser'
import { planRun } from '../../../../tools/tasks/plan'

const url = (name: string) => `file:///repo/tasks/${name}.ts`
const ran: string[] = []
const record = (name: string) => () => {
  ran.push(name)
}

const named = (task: AnyTask, ...commandLineArguments: string[]): NamedInvocation => {
  const outcome = bindCommandLineArguments(task, commandLineArguments)
  if (!('typedInvocation' in outcome)) {
    throw new Error(`${task.name} ${commandLineArguments.join(' ')} did not parse`)
  }
  return { typedInvocation: outcome.typedInvocation, commandLineArguments }
}

const planOf = (...namedInvocations: NamedInvocation[]): Plan => {
  const plan = planRun(namedInvocations)
  if ('refusalMessages' in plan) {
    throw new Error(plan.refusalMessages.join('\n'))
  }
  return plan
}

const versioned = plainParser({ positionals: [{ name: 'version' }] })

const build = defineTask(url('build'), { description: 'Build', run: record('build') })
const migrate = defineTask(url('migrate'), { description: 'Migrate', parser: versioned, run: record('migrate') })
const deploy = defineTask(url('deploy'), {
  description: 'Deploy',
  parser: versioned,
  run: record('deploy'),
  dependsOn: (dependency) => [
    build,
    dependency(migrate, { taskArguments: (version) => [version, {}], onlyWhen: (version) => version !== 'dry' }),
  ],
})
const notify = defineTask(url('notify'), { description: 'Notify', run: record('notify'), runsAfter: [deploy] })
const cleanUp = defineTask(url('cleanUp'), {
  description: 'Clean up',
  run: record('cleanUp'),
  runsAfterEvenOnFailure: [deploy],
})
const wipe = defineTask(url('wipe'), { description: 'Wipe', run: record('wipe'), isDestructive: true })
const needsWipe = defineTask(url('needsWipe'), { description: 'x', run: record('needsWipe'), dependsOn: [wipe] })
const needsMigrate = defineTask(url('needsMigrate'), {
  description: 'x',
  run: record('needsMigrate'),
  dependsOn: [migrate],
})
const broken = defineTask(url('broken'), {
  description: 'Breaks',
  run: () => {
    throw new Error('it broke')
  },
})
const afterBroken = defineTask(url('afterBroken'), {
  description: 'x',
  run: record('afterBroken'),
  dependsOn: [broken],
})

describe('the walk and the plan', () => {
  it('adds every dependency once, before what depends on it, and keeps the named order otherwise', () => {
    const plan = planOf(named(notify), named(deploy, '1.2'), named(build))
    expect(plan.plannedInvocations.map((entry) => entry.invocation.displayName)).toEqual([
      'build',
      'migrate 1.2',
      'deploy 1.2',
      'notify',
    ])
    expect(
      plan.plannedInvocations.find((entry) => entry.invocation.displayName === 'build')?.invocation
        .isNamedOnCommandLine
    ).toBe(true)
  })

  it('says what will happen to each, and why it is in the run', () => {
    const plan = planOf(named(deploy, '1.2'), named(notify))
    expect(
      plan.plannedInvocations.map(({ action, reason, inclusionReasons }) => ({ action, reason, inclusionReasons }))
    ).toEqual([
      {
        action: 'run',
        reason: { kind: 'notChecked' },
        inclusionReasons: [{ kind: 'dependencyOf', displayName: 'deploy 1.2', isConditional: false }],
      },
      {
        action: 'maybe',
        reason: { kind: 'notChecked' },
        inclusionReasons: [{ kind: 'dependencyOf', displayName: 'deploy 1.2', isConditional: true }],
      },
      { action: 'run', reason: { kind: 'notChecked' }, inclusionReasons: [] },
      {
        action: 'run',
        reason: { kind: 'notChecked' },
        inclusionReasons: [{ kind: 'runsAfter', displayName: 'deploy 1.2' }],
      },
    ])
    expect(formatPlan(plan)).toBe(
      [
        'plan',
        '  #  task         action  reason       in the run',
        '  1  build        run     not checked  for deploy 1.2',
        '  2  migrate 1.2  maybe   not checked  for deploy 1.2 (conditional)',
        '  3  deploy 1.2   run     not checked',
        '  4  notify       run     not checked  after deploy 1.2',
      ].join('\n')
    )
  })

  it('pads the number and the reason, so that the last column lines up whatever their widths', () => {
    const steps = Array.from({ length: 10 }, (_, index) =>
      defineTask(url(`step${index + 1}`), { description: 'x', run: record(`step${index + 1}`) })
    )
    const plan = planOf(...steps.map((step) => named(step)))
    const lines = formatPlan({
      ...plan,
      plannedInvocations: plan.plannedInvocations.map(
        (entry, index): PlannedInvocation => ({
          ...entry,
          reason:
            index === 9
              ? { kind: 'inputFileChanged', filePath: 'src/a.ts', otherChangedFileCount: 2 }
              : { kind: 'neverPassed' },
          inclusionReasons: [{ kind: 'dependencyOf', displayName: 'all', isConditional: false }],
        })
      ),
    }).split('\n')
    expect(lines.slice(0, 3)).toEqual([
      'plan',
      '   #  task    action  reason                      in the run',
      '   1  step1   run     no pass recorded            for all',
    ])
    expect(lines[11]).toBe('  10  step10  run     input changed: src/a.ts +2  for all')
  })

  it('pads the reason column to the widest reason of at most 32 characters, and lets a longer one overflow on its own line', () => {
    const steps = ['short', 'long', 'other'].map((name) =>
      defineTask(url(name), { description: 'x', run: record(name) })
    )
    const plan = planOf(...steps.map((step) => named(step)))
    const longPath = 'src/features/economic/specs/customersapi.v3.1.0.json'
    const reasons: PlannedInvocation['reason'][] = [
      { kind: 'unchanged', passedAtMs: 0, checkedAtMs: 12 * 60_000, hasIrrelevantStateChanges: false },
      { kind: 'inputFileChanged', filePath: longPath, otherChangedFileCount: 0 },
      // 32 characters: the widest that still sets the column's width
      { kind: 'inputFileChanged', filePath: 'src/abcdefg.ts', otherChangedFileCount: 2 },
    ]
    const lines = formatPlan({
      ...plan,
      plannedInvocations: plan.plannedInvocations.map(
        (entry, index): PlannedInvocation => ({
          ...entry,
          reason: reasons[index] ?? { kind: 'neverPassed' },
          inclusionReasons: [{ kind: 'dependencyOf', displayName: 'all', isConditional: false }],
        })
      ),
    }).split('\n')
    expect(lines).toEqual([
      'plan',
      '  #  task   action  reason                            in the run',
      '  1  short  run     unchanged, passed 12 min ago      for all',
      `  2  long   run     input changed: ${longPath}  for all`,
      '  3  other  run     input changed: src/abcdefg.ts +2  for all',
    ])
  })

  it('adds the target of a hook with no arguments when the run has none, and applies a hook to every invocation of it', () => {
    const stamp = defineTask(url('stamp'), { description: 'x', run: record('stamp'), runsBefore: [build] })
    const alone = planOf(named(stamp))
    expect(
      alone.plannedInvocations.map((entry) => [entry.invocation.displayName, entry.invocation.isAddedAsHookTarget])
    ).toEqual([
      ['stamp', false],
      ['build', true],
    ])
    const twice = planOf(named(notify), named(deploy, '1.2'), named(deploy, '1.3'), named(cleanUp))
    expect(twice.plannedInvocations.map((entry) => entry.invocation.displayName)).toEqual([
      'build',
      'migrate 1.2',
      'migrate 1.3',
      'deploy 1.2',
      'deploy 1.3',
      'notify',
      'cleanUp',
    ])
    expect(
      twice.plannedInvocations.find((entry) => entry.invocation.displayName === 'cleanUp')?.inclusionReasons
    ).toEqual([
      { kind: 'runsAfterEvenOnFailure', displayName: 'deploy 1.2' },
      { kind: 'runsAfterEvenOnFailure', displayName: 'deploy 1.3' },
    ])
    expect(alone.plannedInvocations.map((entry) => entry.inclusionReasons)).toEqual([
      [{ kind: 'runsBefore', displayName: 'build' }],
      [{ kind: 'namedByHook' }],
    ])
  })

  it('takes one object met twice in arguments as plain data, and refuses one that refers back to itself', () => {
    const shared = { region: 'eu' }
    expect(findNonPlainValue([shared, { again: shared }], 'its arguments')).toBeUndefined()
    const looped: { self?: unknown } = {}
    looped.self = looped
    expect(findNonPlainValue([looped], 'its arguments')).toBe('its arguments[0].self refers back to itself')
    expect(findNonPlainValue([new Date(0)], 'its arguments')).toBe(
      'its arguments[0] is a Date, not a plain object'
    )
  })

  it('refuses a dependency that cannot run without arguments', () => {
    expect(planRun([named(needsMigrate)])).toEqual({
      refusalMessages: [
        'migrate cannot run without arguments (missing <version>), and needsMigrate depends on it: name it with its arguments, or give them where it is depended on (dependency(migrate, { taskArguments }))',
      ],
    })
  })

  it('refuses a task that deletes reached but not named, and runs it when named', () => {
    expect(planRun([named(needsWipe)])).toEqual({
      refusalMessages: [
        'wipe is destructive (isDestructive), and needsWipe depends on it without it being named: a destructive task runs only when it is named on the command line',
      ],
    })
    expect(
      planOf(named(wipe), named(needsWipe)).plannedInvocations.map((entry) => entry.invocation.displayName)
    ).toEqual(['wipe', 'needsWipe'])
  })

  it('refuses a cycle, named link by link, a hook counted', () => {
    const east: AnyTask = defineTask(url('east'), {
      description: 'x',
      run: record('east'),
      dependsOn: () => [west],
    })
    const west: AnyTask = defineTask(url('west'), {
      description: 'x',
      run: record('west'),
      runsAfter: () => [east],
    })
    expect(planRun([named(east)])).toEqual({
      refusalMessages: [
        [
          'a cycle, which no order can satisfy (every condition, hook and state counts):',
          '  east waits for west: east depends on it (dependsOn)',
          '  west waits for east: west runs after it (runsAfter)',
          'Take one of these declarations out.',
        ].join('\n'),
      ],
    })
  })
})

describe('a run of the plan, in this process', () => {
  it('runs in order, and skips a dependency whose condition says no', async () => {
    ran.length = 0
    const report = await executePlan(planOf(named(deploy, 'dry')), { executor: inProcessExecutor })
    expect(ran).toEqual(['build', 'deploy'])
    expect(report.allPassed).toBe(true)
    expect(report.outcomes.map((one) => [one.invocation.displayName, one.state, one.reason])).toEqual([
      ['build', 'passed', undefined],
      ['migrate dry', 'skipped', 'condition said no (for deploy dry)'],
      ['deploy dry', 'passed', undefined],
    ])
  })

  it('stops at a failure: what depends on it is not run, a runsAfterEvenOnFailure hook still runs, and the summary says so', async () => {
    ran.length = 0
    const cleanUpAfterBroken = defineTask(url('cleanUpAfterBroken'), {
      description: 'x',
      run: record('cleanUpAfterBroken'),
      runsAfterEvenOnFailure: [broken],
    })
    const report = await executePlan(
      planOf(named(broken), named(afterBroken), named(build), named(cleanUpAfterBroken)),
      {
        executor: inProcessExecutor,
      }
    )
    expect(report.allPassed).toBe(false)
    expect(ran).toEqual(['cleanUpAfterBroken'])
    const text = formatSummary(report).replace(/\d+ ms/g, 'N ms')
    expect(text).toBe(
      [
        'summary',
        '  broken              failed   N ms  Error: it broke',
        '  build               not run        the run stopped: broken failed',
        '  afterBroken         not run        broken failed',
        '  cleanUpAfterBroken  passed   N ms',
      ].join('\n')
    )
  })

  it('goes on with what does not need the failed one when asked to keep going', async () => {
    ran.length = 0
    const report = await executePlan(planOf(named(afterBroken), named(build)), {
      executor: inProcessExecutor,
      keepGoing: true,
    })
    expect(ran).toEqual(['build'])
    expect(report.outcomes.map((one) => one.state)).toEqual(['passed', 'failed', 'not run'])
  })

  it('puts the wrapper a repository gives around the run of every task, and gives back each result', async () => {
    const steps: string[] = []
    const answer = defineTask(url('answer'), {
      description: 'x',
      parser: versioned,
      run: (version) => `v${version}`,
    })
    const report = await executePlan(planOf(named(answer, '3')), {
      executor: inProcessExecutor,
      wrapper: async (invocation, next) => {
        steps.push(`before ${invocation.displayName}`)
        const result = await next()
        steps.push(`after ${invocation.displayName}`)
        return result
      },
    })
    expect(steps).toEqual(['before answer 3', 'after answer 3'])
    expect(report.outcomes[0]?.result).toBe('v3')
  })
})

describe('states in the plan', () => {
  const berthPlan = defineState<{ changedBerthCount: number }>('database.berths', { isChangedOnlyByTasks: true })
  const guestList = defineState('database.guests', { isChangedOnlyByTasks: true })
  const seedBerths = defineTask(url('seedBerths'), {
    description: 'x',
    run: record('seedBerths'),
    changesState: [berthPlan],
  })
  const printBerthPlan = defineTask(url('printBerthPlan'), {
    description: 'x',
    run: record('printBerthPlan'),
    readsState: [berthPlan],
  })

  it('puts a task that changes a state before every task of the run that reads it, and says why', () => {
    const plan = planOf(named(printBerthPlan), named(seedBerths))
    expect(plan.plannedInvocations.map((one) => one.inclusionReasons)).toEqual([
      [],
      [{ kind: 'readsStateChangedBy', displayName: 'seedBerths', stateName: 'database.berths' }],
    ])
    expect(formatPlan(plan)).toBe(
      [
        'plan',
        '  #  task            action  reason       in the run',
        '  1  seedBerths      run     not checked',
        '  2  printBerthPlan  run     not checked  after seedBerths (database.berths)',
      ].join('\n')
    )
    expect(planOf(named(printBerthPlan)).plannedInvocations.map((one) => one.invocation.displayName)).toEqual([
      'printBerthPlan',
    ])
  })

  it('refuses two tasks that each change what the other reads, named link by link', () => {
    const seedGuests = defineTask(url('seedGuests'), {
      description: 'x',
      run: record('seedGuests'),
      readsState: [berthPlan],
      changesState: [guestList],
    })
    const assignBerths = defineTask(url('assignBerths'), {
      description: 'x',
      run: record('assignBerths'),
      readsState: [guestList],
      changesState: [berthPlan],
    })
    const refused = planRun([named(seedGuests), named(assignBerths)])
    expect(refused).toEqual({
      refusalMessages: [
        [
          'a cycle, which no order can satisfy (every condition, hook and state counts):',
          '  seedGuests waits for assignBerths: seedGuests reads database.berths, which it changes (readsState, changesState)',
          '  assignBerths waits for seedGuests: assignBerths reads database.guests, which it changes (readsState, changesState)',
          'Take one of these declarations out.',
        ].join('\n'),
      ],
    })
  })

  it('refuses two states of one name before anything starts', () => {
    const otherBerthPlan = defineState('database.berths')
    const readsTheOther = defineTask(url('readsTheOther'), {
      description: 'x',
      run: record('readsTheOther'),
      readsState: [otherBerthPlan],
    })
    expect(planRun([named(seedBerths), named(readsTheOther)])).toEqual({
      refusalMessages: [
        'two states are named database.berths (one named by seedBerths, one by readsTheOther): give each state its own name, or let both tasks import the one',
      ],
    })
  })
})
