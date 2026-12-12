/**
 * Who the server answers (README, "The site"). What the site records is later printed into Claude's context, so no
 * other page in the browser may reach the server: it answers only requests made to its own local address (a name
 * that resolves here is not enough: DNS rebinding), from its own page, and for the API with the token of this run,
 * which only its own page is given.
 */
import { timingSafeEqual } from 'node:crypto'

export type RequestFacts = {
  /** The `Host` header. */
  readonly host: string | undefined
  /** The `Origin` header: a browser sends it with every request another page makes, and with every POST. */
  readonly origin: string | undefined
  /** The `x-work-token` header. */
  readonly token: string | undefined
}

/** The header the site sends the token of the run in. */
export const TOKEN_HEADER = 'x-work-token'

/** The addresses the server is reached at: the loopback address and its name, with the port. */
export function localHosts(port: number): string[] {
  return [`127.0.0.1:${port}`, `localhost:${port}`]
}

function isSameText(a: string, b: string): boolean {
  const [bytesA, bytesB] = [Buffer.from(a), Buffer.from(b)]
  return bytesA.length === bytesB.length && timingSafeEqual(bytesA, bytesB)
}

/** Why a request for the page or its files is refused; nothing when it is answered. */
export function pageRefusal(request: RequestFacts, hosts: readonly string[]): string | undefined {
  if (request.host === undefined || !hosts.includes(request.host)) {
    return 'this server answers only at its own local address'
  }
  const isFromOwnPage =
    request.origin === undefined ||
    hosts.some((host) => {
      return request.origin === `http://${host}`
    })
  return isFromOwnPage ? undefined : 'this server answers only its own page'
}

/** Why a request to the API is refused; nothing when it is answered. */
export function apiRefusal(
  request: RequestFacts,
  allowed: { hosts: readonly string[]; token: string }
): string | undefined {
  const refusal = pageRefusal(request, allowed.hosts)
  if (refusal) {
    return refusal
  }
  const hasToken = request.token !== undefined && isSameText(request.token, allowed.token)
  return hasToken ? undefined : 'the token of this run is missing or wrong: load the page again'
}
