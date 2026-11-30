import type { AnyTask } from '../../../../tools/tasks/task'
import type { Task } from '../../../../tools/tasks/task'
import { bindCommandLineArguments } from '../../../../tools/tasks/task'
import { defineTask } from '../../../../tools/tasks/task'
/**
 * A task's declaration (tools/tasks/task.ts): what it gives the runner, and the types the compiler infers and checks.
 * The type tests are `expectTypeOf` and `@ts-expect-error` lines: `task check` (tsc) fails when an inferred type widens
 * or a wrong argument compiles; at run time they do nothing.
 */
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { isTask } from '../../../../tools/tasks/task'
import { it } from 'vitest'
import { plainParser } from '../../../../tools/tasks/parser'
import { taskNameOfFile } from '../../../../tools/tasks/task'

const url = (name: string) => `file:///repo/tasks/${name}.ts`

const migrate = defineTask(url('migrate'), {
  description: 'Bring the database to a version',
  parser: plainParser({ positionals: [{ name: 'version' }], options: { force: { valueType: 'boolean' } } }),
  run: async (version, options) => ({ version, forced: options.force }),
})

const build = defineTask(url('build'), { description: 'Build it', run: (): number => 7 })

const deploy = defineTask(url('deploy'), {
  description: 'Deploy what was built',
  parser: plainParser({
    positionals: [{ name: 'version' }, { name: 'targets', isVariadic: true }],
    options: { force: { valueType: 'boolean' }, region: { valueType: 'string' } },
  }),
  run: async (version, targets, options) => ({
    deployed: targets.map((one) => `${version}@${one}`),
    region: options.region,
  }),
  dependsOn: (dependency) => [
    build,
    dependency(migrate, {
      taskArguments: (version) => [version, { force: false }],
      onlyWhen: (version) => version !== 'dry',
    }),
  ],
  inputFiles: ['deploy/**/*.yaml'],
  readsWholeRepository: true,
})

describe('the types a task is given', () => {
  it('infers run from the parser, and the result from the function', () => {
    expectTypeOf(deploy).toEqualTypeOf<
      Task<
        [string, string[], { force: boolean; region?: string }],
        { deployed: string[]; region: string | undefined },
        undefined
      >
    >()
    expectTypeOf(build).toEqualTypeOf<Task<[], number, undefined>>()
    expectTypeOf(migrate.run).parameters.toEqualTypeOf<[string, { force: boolean }]>()
  })

  it('refuses a run whose parameters are not what the parser gives', () => {
    defineTask(url('wrong'), {
      description: 'x',
      parser: plainParser({ positionals: [{ name: 'count' }] }),
      // @ts-expect-error the parser gives a string, not a number
      run: (count: number) => count,
    })
    defineTask(url('wrongToo'), {
      description: 'x',
      parser: plainParser({ positionals: [{ name: 'count' }] }),
      // @ts-expect-error the options object comes last, and it has no flag named force
      run: (_count, options) => options.force,
    })
  })

  it('refuses a result that is not plain data, and arguments that are not', () => {
    // @ts-expect-error a Date does not cross to a worker as itself
    defineTask(url('dated'), { description: 'x', run: () => new Date() })
    const notPlain: { parse(commandLineArguments: readonly string[]): { taskArguments: [Date] }; help(): string } =
      {
        parse: () => ({ taskArguments: [new Date()] }),
        help: () => '',
      }
    // @ts-expect-error arguments are plain data
    defineTask(url('datedArgs'), { description: 'x', parser: notPlain, run: (when) => String(when) })
  })

  it("checks a dependency's arguments against that task's parameters, and its functions against the dependent's", () => {
    defineTask(url('a'), {
      description: 'x',
      parser: plainParser({ positionals: [{ name: 'version' }] }),
      run: () => undefined,
      // @ts-expect-error migrate takes a version and its options
      dependsOn: (dependency) => [dependency(migrate, { taskArguments: (version) => [version] })],
    })
    defineTask(url('b'), {
      description: 'x',
      parser: plainParser({ positionals: [{ name: 'version' }] }),
      run: () => undefined,
      dependsOn: (dependency) => [
        // @ts-expect-error migrate has no option named forced
        dependency(migrate, { taskArguments: ['latest', { force: true, forced: true }] }),
      ],
    })
    defineTask(url('c'), {
      description: 'x',
      parser: plainParser({ positionals: [{ name: 'version' }] }),
      run: () => undefined,
      dependsOn: (dependency) => [
        dependency(migrate, {
          taskArguments: ['latest', { force: true }],
          // @ts-expect-error the dependent's own first argument is a string
          onlyWhen: (version: number) => version > 1,
        }),
      ],
    })
    defineTask(url('d'), {
      description: 'x',
      run: () => undefined,
      // @ts-expect-error a dependency, a hook's target and what may be invalidated are tasks
      runsBefore: [{ name: 'build' }],
    })
  })

  it('types the parameters of taskArguments and onlyWhen from the dependent', () => {
    defineTask(url('e'), {
      description: 'x',
      parser: plainParser({ positionals: [{ name: 'version' }], options: { dryRun: { valueType: 'boolean' } } }),
      run: () => undefined,
      dependsOn: (dependency) => [
        dependency(migrate, {
          taskArguments: (version, options) => {
            expectTypeOf(version).toEqualTypeOf<string>()
            expectTypeOf(options).toEqualTypeOf<{ dryRun: boolean }>()
            return [version, { force: options.dryRun }]
          },
        }),
      ],
    })
  })

  it('is a task of any arguments to the runner', () => {
    expectTypeOf(deploy).toExtend<AnyTask>()
    expectTypeOf(build).toExtend<AnyTask>()
  })
})

describe('what a task gives the runner', () => {
  it('is named as its file, and marked as a task', () => {
    expect(deploy.name).toBe('deploy')
    expect(taskNameOfFile('file:///C:/repo/tasks/makeIt.ts')).toBe('makeIt')
    expect(isTask(deploy)).toBe(true)
    expect(isTask({ name: 'deploy' })).toBe(false)
    expect(deploy.acceptsArguments).toBe(true)
    expect(build.acceptsArguments).toBe(false)
  })

  it('says what it declared, with the defaults of what it did not declare', () => {
    expect(deploy).toMatchObject({
      readsWholeRepository: true,
      readsState: [],
      changesState: [],
      isDestructive: false,
      listensToStopSignal: false,
      isSafeToKill: false,
    })
    expect(deploy.inputFilesFor('1.2', [], { force: false })).toEqual(['deploy/**/*.yaml'])
    expect(deploy.outputFilesFor('1.2', [], { force: false })).toEqual([])
    expect(deploy.runsBefore()).toEqual([])
  })

  it('gives its file lists by its arguments, when it declares them as a function of them', () => {
    const migrateOne = defineTask(url('migrateOne'), {
      description: 'Migrate one database to a version',
      parser: plainParser({ positionals: [{ name: 'database' }, { name: 'version' }] }),
      run: () => undefined,
      inputFiles: (database, version) => {
        expectTypeOf(database).toEqualTypeOf<string>()
        return [`migrations/${database}/${version}/*.sql`]
      },
      outputFiles: (database) => [`schema/${database}.json`],
    })
    const outcome = bindCommandLineArguments(migrateOne, ['tenant', '7'])
    if (!('typedInvocation' in outcome)) {
      throw new Error('the command-line arguments should have parsed')
    }
    expect(outcome.typedInvocation.inputFiles).toEqual(['migrations/tenant/7/*.sql'])
    expect(outcome.typedInvocation.outputFiles).toEqual(['schema/tenant.json'])
    defineTask(url('wrongFiles'), {
      description: 'x',
      parser: plainParser({ positionals: [{ name: 'database' }] }),
      run: () => undefined,
      // @ts-expect-error the parser gives a string, not a number
      inputFiles: (database: number) => [`schema/${database}`],
    })
    defineTask(url('noArguments'), {
      description: 'x',
      run: () => undefined,
      // @ts-expect-error a task with no arguments is given none
      outputFiles: (database: string) => [database],
    })
  })

  it('lists its dependencies, with their arguments made from its own', async () => {
    const [first, second] = deploy.dependsOn()
    expect(first).toMatchObject({ task: build, invocationFor: undefined, onlyWhen: undefined })
    expect(second?.task).toBe(migrate)
    expect(second?.onlyWhen?.('dry', [], { force: false })).toBe(false)
    const made = second?.invocationFor?.('1.2', ['eu'], { force: false })
    expect(made?.taskArguments).toEqual(['1.2', { force: false }])
    expect(await made?.run()).toEqual({ version: '1.2', forced: false })
  })

  it('binds its command-line arguments through its parser, and runs its function with them', async () => {
    const outcome = bindCommandLineArguments(deploy, ['1.2', 'eu', 'us', '--region', 'north'])
    if (!('typedInvocation' in outcome)) {
      throw new Error('the command-line arguments should have parsed')
    }
    expect(outcome.taskArguments).toEqual(['1.2', ['eu', 'us'], { force: false, region: 'north' }])
    expect(await outcome.typedInvocation.run()).toEqual({ deployed: ['1.2@eu', '1.2@us'], region: 'north' })
    expect(bindCommandLineArguments(deploy, ['--nope'])).toEqual({
      errorMessages: ['unknown option --nope', 'missing <version>'],
    })
    expect(bindCommandLineArguments(build, ['x'])).toEqual({
      errorMessages: ['it takes no arguments, and was given "x"'],
    })
    expect(bindCommandLineArguments(build, ['-h'])).toEqual({ helpRequested: true })
  })

  it('takes its lists as functions too, for tasks that import each other', () => {
    const later = defineTask(url('later'), { description: 'x', run: () => undefined, runsAfter: () => [deploy] })
    expect(later.runsAfter()).toEqual([deploy])
  })
})
