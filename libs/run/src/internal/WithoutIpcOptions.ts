/**
 * No option of an IPC channel: none reaches the child, on any system. cmd.exe hands it on to no program, and a package
 * manager, which is node, takes it for itself.
 */
export type WithoutIpcOptions = { ipc?: never; ipcInput?: never; serialization?: never; gracefulCancel?: never }
