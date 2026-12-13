import { ApiError } from '../../site/src/api/ApiError'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { jsonOrThrow } from '../../site/src/api/jsonOrThrow'

describe(jsonOrThrow.name, () => {
  it('gives the body of an answer, and throws the reason of a refusal with what settled it', async () => {
    expect(await jsonOrThrow(Response.json({ a: 1 }))).toEqual({ a: 1 })
    const settled = { at: 'x', by: 'owner', how: 'answered' }
    const refusal = jsonOrThrow(Response.json({ error: 'settled', settled }, { status: 409 }))
    await expect(refusal).rejects.toMatchObject({ message: 'settled', status: 409, settled })
  })

  it('throws an ApiError for an answer that is no JSON, and says the status of a refusal that is none', async () => {
    await expect(jsonOrThrow(new Response('<html>'))).rejects.toBeInstanceOf(ApiError)
    await expect(jsonOrThrow(new Response('<html>', { status: 502 }))).rejects.toMatchObject({
      message: 'the server answered 502',
    })
  })
})
