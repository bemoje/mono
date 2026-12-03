import type { TaskReport } from './TaskReport'

/** The end of a run: every task's report, and why the run was ended when it could not go on. */
export interface QueueReport<TaskNames extends string> {
  taskReports: ReadonlyMap<TaskNames, Readonly<TaskReport>>
  /** Set when the run was ended because something could not be put right. */
  fatalReason?: string
}
