/**
 * How a running node may be stopped: left to end (`'wait'`), asked through its stop signal and ended after a time
 * (`'signal'`), asked through its stop signal and left to end however long it takes (`'signalAndWait'`), or ended at
 * once (`'kill'`).
 */
export type StopMode = 'wait' | 'signal' | 'signalAndWait' | 'kill'
