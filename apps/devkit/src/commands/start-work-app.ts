import { startWorkApp } from '@bemoje/monorepo/startWorkApp'

/** `dk start-work-app`: starts the site of the work app, and opens it in the browser once it listens. */
export async function startWorkAppAction(): Promise<void> {
  await startWorkApp()
}
