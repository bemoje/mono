/**
 * What a command calls once, when the commands of its tree are complete: its steps, which may still add to the tree,
 * and then its last steps, which see what every step added.
 */
export class CommandPreparation {
  readonly #steps: (() => void)[] = []
  #lastSteps: (() => void)[] = []
  readonly #ofSubcommands: () => CommandPreparation[]
  #isPrepared?: boolean
  #isRunning?: boolean

  constructor(
    /** gives those of the subcommands that there are when it is called, as one may be added at any time */
    ofSubcommands: () => CommandPreparation[]
  ) {
    this.#ofSubcommands = ofSubcommands
  }

  addStep(step: () => void): void {
    this.#steps.push(step)
  }

  addLastStep(step: () => void): void {
    this.#lastSteps.push(step)
  }

  /** calls what was not called yet, of the command and of all below it, each command's before those below it */
  run(): void {
    // what is called may render help, which comes here again: the tree is not
    // complete before the first of the calls is done
    const isNested = this.#isRunning
    this.#isRunning = true
    try {
      // again: one may add a command where the walk has passed
      let isAnyCalled: boolean
      do {
        isAnyCalled = this.#callSteps()
      } while (isAnyCalled)
      if (!isNested) {
        this.#callLastSteps()
      }
    } finally {
      this.#isRunning = isNested
    }
  }

  // whether any was called
  #callSteps(): boolean {
    let isAnyCalled = false
    if (!this.#isPrepared) {
      // first: what is called may render help
      this.#isPrepared = true
      for (const step of this.#steps) {
        step()
        isAnyCalled = true
      }
    }
    for (const preparation of this.#ofSubcommands()) {
      isAnyCalled = preparation.#callSteps() || isAnyCalled
    }
    return isAnyCalled
  }

  // in rounds: one added while they run sees what all the others added
  #callLastSteps(): void {
    let round = this.#takeLastSteps()
    while (round.length) {
      for (const step of round) {
        step()
      }
      round = this.#takeLastSteps()
    }
  }

  // of the command and of all below it, out of the lists: each is called once
  #takeLastSteps(): (() => void)[] {
    const own = this.#lastSteps
    this.#lastSteps = []
    return [
      ...own,
      ...this.#ofSubcommands().flatMap((preparation) => {
        return preparation.#takeLastSteps()
      }),
    ]
  }
}
