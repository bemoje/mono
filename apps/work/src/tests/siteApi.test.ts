import { ApiError } from '../../site/src/api/ApiError'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { followChanges } from '../../site/src/api/changeStream'
import { it } from 'vitest'
import { jsonOrThrow } from '../../site/src/api/jsonOrThrow'
import { readStoredStrings } from '../../site/src/utils/storage'
import { useCopy } from '../../site/src/composables/useCopy'
import { writeStored } from '../../site/src/utils/storage'
import { vi } from 'vitest'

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

describe(useCopy.name, () => {
  const writeText = vi.fn<(text: string) => Promise<void>>()
  beforeEach(() => {
    vi.useFakeTimers()
    vi.stubGlobal('navigator', { clipboard: { writeText } })
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    writeText.mockReset()
  })

  it('says for a few seconds that the browser refused a copy, and does not throw', async () => {
    writeText.mockRejectedValueOnce(new DOMException('denied', 'NotAllowedError'))
    const { copied, failed, copy } = useCopy()
    expect([await copy('Q1'), copied.value, failed.value]).toEqual([false, '', true])
    vi.advanceTimersByTime(4000)
    expect(failed.value).toBe(false)
  })

  it('says what a second copy copied for as long as a first one does', async () => {
    writeText.mockResolvedValue()
    const { copied, copy } = useCopy()
    await copy('Q1')
    vi.advanceTimersByTime(1000)
    await copy('Q2')
    vi.advanceTimersByTime(1000)
    expect(copied.value).toBe('Q2')
  })
})

describe(followChanges.name, () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('reports a handler that throws, and follows the changes on', async () => {
    const twoChanges = new TextEncoder().encode('data: changed\n\ndata: changed\n\n')
    const body = new ReadableStream<Uint8Array>({
      start: (controller) => {
        controller.enqueue(twoChanges)
      },
    })
    vi.stubGlobal('document', {
      querySelector: () => {
        return null
      },
    })
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(body)))
    const reported = vi.spyOn(console, 'error').mockImplementation(() => {})
    const failure = new Error('the page broke')
    const onChange = vi
      .fn()
      .mockImplementationOnce(() => {
        throw failure
      })
      .mockImplementation(() => {})
    const stop = followChanges({ onChange, onRefused: vi.fn() })
    await vi.waitFor(() => {
      expect(onChange).toHaveBeenCalledTimes(2)
    })
    stop()
    expect(reported).toHaveBeenCalledWith(expect.any(String), failure)
  })
})

describe(readStoredStrings.name, () => {
  const storageSaying = (kept: string | null) => {
    vi.stubGlobal('window', {
      localStorage: {
        getItem: () => {
          return kept
        },
        setItem: () => {
          throw new DOMException('full', 'QuotaExceededError')
        },
      },
    })
  }
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('reads the texts of the object kept, and none of what is no text, no object or no JSON', () => {
    storageSaying('{"a":"x","b":1}')
    expect(readStoredStrings('localStorage', 'k')).toEqual({ a: 'x' })
    for (const kept of ['[1]', '"x"', '{', null]) {
      storageSaying(kept)
      expect(readStoredStrings('localStorage', 'k'), String(kept)).toEqual({})
    }
  })

  it('keeps nothing, and throws nothing, where the storage is full', () => {
    storageSaying(null)
    expect(writeStored('localStorage', 'k', 'x')).toBeUndefined()
  })
})
