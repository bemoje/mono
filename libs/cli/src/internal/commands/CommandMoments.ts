import type { ICommand } from '../../types/ICommand'
import { addRemovable } from './addRemovable'
import { commandsFromRoot } from './commandsFromRoot'
import { commandsWithin } from './commandsWithin'

const MOMENTS = ['onSetup', 'onCommandsAdded', 'onReady'] as const

type Moment = (typeof MOMENTS)[number]

type Addition = 'command' | 'argument' | 'option' | 'option override'

// an earlier callback of the moment may rely on these not being added
const FORBIDDEN_IN: Readonly<Record<Moment, readonly Addition[]>> = {
  onSetup: [],
  onCommandsAdded: ['command'],
  onReady: ['command', 'argument', 'option', 'option override'],
}

type MomentCallback = { moment: Moment; callback: () => unknown; isCalled?: boolean }

/**
 * Runs the callbacks that plugins add for the moments before an app is ready: `'onSetup'`, `'onCommandsAdded'` and
 * `'onReady'`.
 *
 * Every command has one of these objects. The object of the root runs the callbacks of the whole app once, before the
 * first command line is parsed or the first help is rendered.
 */
export class CommandMoments {
  readonly #cmd: ICommand
  readonly #momentsOf: (cmd: ICommand) => CommandMoments
  readonly #callbacks: MomentCallback[] = []
  // only the list of the root is used: its first moment runs now, or runs next
  readonly #momentsToCome: Moment[] = [...MOMENTS]
  #isRunning = false

  constructor(
    cmd: ICommand,
    /** Gives the object of another command of the app. */
    momentsOf: (cmd: ICommand) => CommandMoments
  ) {
    this.#cmd = cmd
    this.#momentsOf = momentsOf
  }

  /**
   * Adds a `callback` for a moment, and returns the function that takes it out again.
   *
   * @throws When the moment has ended, because the callback would never run.
   */
  add(moment: Moment, callback: () => unknown): () => void {
    if (this.#ofRoot().#hasEnded(moment)) {
      throw new Error(
        `Cannot add a callback of ${moment} to "${this.#cmd.name}": that moment has ended, so it would never run.`
      )
    }
    return addRemovable(this.#callbacks, { moment, callback })
  }

  /**
   * Runs every callback of the app that has not run yet. It does nothing when one of those callbacks calls it.
   *
   * @throws What a callback throws, and when a callback returns a promise, because nothing waits for it.
   */
  run(): void {
    this.#ofRoot().#runMoments()
  }

  /**
   * Checks that something may be added now.
   *
   * @throws When a callback is running that may not add it: no command can be added in `'onCommandsAdded'`, and nothing
   * in `'onReady'`.
   */
  assertCanAdd(addition: Addition, name: string): void {
    const running = this.#ofRoot().#runningMoment()
    if (running && FORBIDDEN_IN[running].includes(addition)) {
      throw new Error(
        `Cannot add the ${addition} "${name}" to "${this.#cmd.name}" in a callback of ${running}: ` +
          'add a command in onSetup, and anything else in onSetup or onCommandsAdded.'
      )
    }
  }

  /**
   * Checks that the callbacks of a command that was created on its own, and of the commands below it, can still run in
   * this app.
   *
   * @throws When one of them is for a moment that has ended.
   */
  assertCanAdopt(made: ICommand): void {
    const root = this.#ofRoot()
    const late = this.#callbacksWithin(made).find(({ moment, isCalled }) => {
      return !isCalled && root.#hasEnded(moment)
    })
    if (late) {
      throw new Error(
        `Cannot add the command "${made.name}" to "${this.#cmd.name}": ` +
          `it has a callback of ${late.moment}, and that moment has ended, so it would never run.`
      )
    }
  }

  #ofRoot(): CommandMoments {
    return this.#momentsOf(commandsFromRoot(this.#cmd)[0])
  }

  #hasEnded(moment: Moment): boolean {
    return !this.#momentsToCome.includes(moment)
  }

  #runningMoment(): Moment | undefined {
    return this.#isRunning ? this.#momentsToCome[0] : undefined
  }

  #runMoments(): void {
    if (this.#isRunning) {
      return
    }
    this.#isRunning = true
    try {
      while (this.#momentsToCome.length) {
        this.#runMoment(this.#momentsToCome[0])
        this.#momentsToCome.shift()
      }
    } finally {
      this.#isRunning = false
    }
  }

  // the callbacks run in rounds, as one of them may add a callback or a command
  #runMoment(moment: Moment): void {
    let round = this.#waitingFor(moment)
    while (round.length) {
      for (const waiting of round) {
        // this is set first, so that a callback that throws is not called again
        waiting.isCalled = true
        if (waiting.callback() instanceof Promise) {
          throw new TypeError(
            `A callback of ${moment} returned a promise: nothing waits for it, so what it adds may come too late.`
          )
        }
      }
      round = this.#waitingFor(moment)
    }
  }

  #waitingFor(moment: Moment): MomentCallback[] {
    return this.#callbacksWithin(this.#cmd).filter((callback) => {
      return callback.moment === moment && !callback.isCalled
    })
  }

  #callbacksWithin(cmd: ICommand): MomentCallback[] {
    return commandsWithin(cmd).flatMap((command) => {
      return this.#momentsOf(command).#callbacks
    })
  }
}
