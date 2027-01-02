import type { ICommand } from '../../types/ICommand'
import { addRemovable } from './addRemovable'
import { commandsFromRoot } from './commandsFromRoot'
import { commandsWithin } from './commandsWithin'

const MOMENTS = ['onSetup', 'onCommandsAdded', 'onReady'] as const

type Moment = (typeof MOMENTS)[number]

type Addition = 'command' | 'argument' | 'option' | 'option override'

// what an earlier callback of the moment may have relied on not being added
const FORBIDDEN_IN: Readonly<Record<Moment, readonly Addition[]>> = {
  onSetup: [],
  onCommandsAdded: ['command'],
  onReady: ['command', 'argument', 'option', 'option override'],
}

type MomentCallback = { moment: Moment; callback: () => unknown; isCalled?: boolean }

/**
 * The callbacks of a command for the moments that an app goes through once, before it parses its first command line or
 * renders its first help. How far the app is, is kept by the root.
 */
export class CommandMoments {
  readonly #cmd: ICommand
  readonly #momentsOf: (cmd: ICommand) => CommandMoments
  readonly #callbacks: MomentCallback[] = []
  // used on the root alone: the first runs now, or is the next to run
  readonly #momentsToCome: Moment[] = [...MOMENTS]
  #isRunning = false

  constructor(
    cmd: ICommand,
    /** gives the callbacks of another command of the app */
    momentsOf: (cmd: ICommand) => CommandMoments
  ) {
    this.#cmd = cmd
    this.#momentsOf = momentsOf
  }

  /** Adds a callback, and gives what takes it out again. Throws for a moment that has ended. */
  add(moment: Moment, callback: () => unknown): () => void {
    if (this.#ofRoot().#hasEnded(moment)) {
      throw new Error(
        `Cannot add a callback of ${moment} to "${this.#cmd.name}": that moment has ended, so it would never run.`
      )
    }
    return addRemovable(this.#callbacks, { moment, callback })
  }

  /** Runs the callbacks of the whole app that did not run yet. Called by one of them, it does nothing. */
  run(): void {
    this.#ofRoot().#runMoments()
  }

  /** Throws for an addition that the callbacks of the running moment may not make. */
  assertCanAdd(addition: Addition, name: string): void {
    const running = this.#ofRoot().#runningMoment()
    if (running && FORBIDDEN_IN[running].includes(addition)) {
      throw new Error(
        `Cannot add the ${addition} "${name}" to "${this.#cmd.name}" in a callback of ${running}: ` +
          'add a command in onSetup, and anything else in onSetup or onCommandsAdded.'
      )
    }
  }

  /** Throws for a command made elsewhere, or one below it, with a callback for a moment that has ended here. */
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

  // in rounds: a callback may add others, and commands that have some
  #runMoment(moment: Moment): void {
    let round = this.#waitingFor(moment)
    while (round.length) {
      for (const waiting of round) {
        // first: one that throws is not called again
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
