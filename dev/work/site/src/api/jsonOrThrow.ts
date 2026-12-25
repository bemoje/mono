import type { SiteSettlement } from '../../../src/server/siteFacts'
import { ApiError } from './ApiError'
import { toError } from '@bemoje/object/toError'

/** What a refusal's body says, when it says anything. */
type RefusalBody = { readonly error?: string; readonly settled?: SiteSettlement }

/**
 * The body of an answer, in the shape its route answers (`src/server/siteFacts.ts`). Throws an `ApiError`: with the
 * server's reason when it refused, and when an answer it did not refuse is no JSON.
 */
export async function jsonOrThrow<Body>(response: Response): Promise<Body> {
  if (!response.ok) {
    const refusal = await refusalBodyOf(response)
    throw new ApiError(refusal.error ?? `the server answered ${response.status}`, response.status, refusal.settled)
  }
  try {
    // The cast holds because each route answers the shape of siteFacts.ts its caller names
    return (await response.json()) as Body
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new ApiError('the answer was no JSON', response.status)
    }
    throw toError(error)
  }
}

async function refusalBodyOf(response: Response): Promise<RefusalBody> {
  try {
    // The cast holds because a refusal of the server is `{ error, settled? }`; another's body says nothing
    return (await response.json()) as RefusalBody
  } catch (error) {
    if (error instanceof SyntaxError) {
      return {}
    }
    throw toError(error)
  }
}
