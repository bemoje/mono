/** Why the console is not live: the server is gone, or it was started again and refuses this page's token. */
export type ConnectionLoss = {
  readonly at: number
  readonly why: 'gone' | 'restarted' | 'said'
  readonly said: string
}
