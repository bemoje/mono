/**
 * No option of an IPC channel: none reaches the child, on any system. cmd.exe hands it on to no program, and a package
 * manager, which is node, takes it for itself.
 */
export type WithoutIpcOptions = {
  /** @deprecated Not taken: no IPC channel reaches the child. */
  ipc?: never
  /** @deprecated Not taken: no IPC channel reaches the child. */
  ipcInput?: never
  /** @deprecated Not taken: no IPC channel reaches the child. */
  serialization?: never
  /** @deprecated Not taken: no IPC channel reaches the child. */
  gracefulCancel?: never
}
