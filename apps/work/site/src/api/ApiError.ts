/** A request the server refused, as the site reads it. */
import type { SiteSettlement } from '../../../src/server/siteFacts'

const FORBIDDEN = 403

/** Whether the server refused the token by this status: it was started again, with a new one. */
export function isRestartedStatus(status: number): boolean {
  return status === FORBIDDEN
}

/** The server refused a request: its reason, and its status. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    /** What settled the thing a write would settle, when the server refused it with a 409. */
    readonly settled?: SiteSettlement
  ) {
    super(message)
    this.name = 'ApiError'
  }

  /** The server refused the token: it was started again, with a new one. */
  get isRestarted(): boolean {
    return isRestartedStatus(this.status)
  }
}
