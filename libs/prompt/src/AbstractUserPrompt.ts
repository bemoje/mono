import type { ICommonPromptFields } from './types/ICommonPromptFields'
import type { PromptType } from 'prompts'
import type { Options as PromptsOptions } from 'prompts'
import { Stream } from 'stream'
import type { TOnState } from './types/TOnState'
import type { TStdin } from './types/TStdin'
import type { TStdout } from './types/TStdout'
import { cloneDeepWith } from 'es-toolkit/object'
import prompts from 'prompts'
import { setNonEnumerable } from '@bemoje/object/setNonEnumerable'

/**
 * Interactive terminal user prompts.
 */
export abstract class AbstractUserPrompt<Data extends ICommonPromptFields, RVal> {
  /**
   * The data holding the selections from this builder class
   */
  protected data: Data

  /**
   * @param type - The type of prompt
   * @param message - The message to display to the user
   */
  constructor(type: PromptType, message: string) {
    this.data = { name: 'value', type, message } as Data
    setNonEnumerable(this, 'data')
  }

  /**
   * The name that the answer is passed on under: in the answers that the listeners given to `run` get, and in the
   * `values` that `format` gets. Defaults to 'value'. What `run` returns does not depend on it.
   */
  name(name: string) {
    this.data.name = name
    return this
  }

  /**
   * On state change callback. Function signature is an object with two properties: value and aborted
   */
  onState(onState: TOnState) {
    this.data.onState = onState
    return this
  }

  /**
   * By default, prompts uses process.stdin for receiving input and process.
   * If you need to use different streams, for instance process.stderr,
   * you can set these with the stdin and stdout properties.
   */
  stdin(stdin: TStdin) {
    this.data.stdin = stdin
    return this
  }

  /**
   * By default, prompts uses process.stdout for writing output.
   * If you need to use different streams, for instance process.stderr,
   * you can set these with the stdin and stdout properties.
   */
  stdout(stdout: TStdout) {
    this.data.stdout = stdout
    return this
  }

  /**
   * Returns a copy of the data object.
   */
  getData() {
    return { ...this.data } as Data
  }

  /**
   * Set the data object.
   */
  setData(data: Partial<Data>) {
    Object.assign(this.data, data)
    return this
  }

  /**
   * Create a copy of the this object. The fields that a subclass adds are carried over as they are.
   */
  clone() {
    const ctor = Object.getPrototypeOf(this).constructor
    const clone = new ctor(this.data.message)
    Object.assign(clone, this)
    // The streams are not copied: a copy of a stream reads and writes nothing. The clone uses the same ones.
    clone.setData(cloneDeepWith(this.data, (value) => (value instanceof Stream ? value : undefined)))
    return clone
  }

  /**
   * Prompt user and receive user input. Returns the answer.
   */
  async run(options?: PromptsOptions): Promise<RVal> {
    return (await this.ask(options)) as RVal
  }

  /**
   * Prompts the user and returns the answer as `prompts` gives it, whatever the name of the prompt is.
   */
  protected async ask(options?: PromptsOptions): Promise<unknown> {
    const answers = await prompts(this.data, options)
    return answers[this.data.name]
  }
}
