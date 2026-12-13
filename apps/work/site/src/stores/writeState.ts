/**
 * The owner's writes, from any place: the one under way, what each refusal said, and what was settled. One write at a
 * time: while one is under way no other starts. A write is named by what it is
 * about: an open row of the Inbox (`Q21`), or a form (`record/w-12`, as its draft is named).
 */
import { ApiError } from '../api/ApiError'
import type { WriteKind } from '../utils/refusals'
import type { Refusal } from '../utils/refusals'
import { computed } from 'vue'
import { connectionLost } from './siteData'
import { markServerRestarted } from './siteData'
import { postWrite } from '../api/workApi'
import { reactive } from 'vue'
import { ref } from 'vue'
import { refreshSiteFacts } from './siteData'
import { refusalOf } from '../utils/refusals'
import { inboxRowNames } from '../utils/inboxRows'
import { selectedName } from './placeState'
import { siteFacts } from './siteData'
import { watch } from 'vue'

/** What a write is for: the name of the row or form, what the owner calls it (`Q21`), and what the server is asked to do. */
export type WriteTarget = { readonly name: string; readonly label: string; readonly kind: WriteKind }

/** What a write sends: the route it posts to, and the JSON body. */
export type WriteRequest = { readonly path: string; readonly body: unknown }

/** What a write that went through left: when, the pill of the pane's head, and what was said. */
export type Receipt = { readonly at: string; readonly pill: string; readonly said: string }

/** The write under way. */
export const writeUnderWay = ref<WriteTarget>()

/** What the server said of a write that did not go through, by the row's name, until it is dismissed. */
export const refusals = reactive<Record<string, Refusal>>({})

/** What a write that went through left, by the row's name. Only a write sent with a receipt leaves one. */
export const receipts = reactive<Record<string, Receipt>>({})

/** The label of what was answered or settled last (a write sent with a receipt), so the pane can say Claude hears of it. */
export const lastReceiptLabel = ref('')

/** Whether a write is under way: no other may start, and the forms are read only meanwhile. */
export const isAnyWriteUnderWay = computed(() => {
  return Boolean(writeUnderWay.value)
})

/** Whether the write of the row or form named `name` is the one under way. */
export function isWriteUnderWay(name: string): boolean {
  return writeUnderWay.value?.name === name
}

/** Whether what is chosen for a row may not change: a write is under way, or the row's refusal is not dismissed. */
export function isWriteFrozen(name: string): boolean {
  return isAnyWriteUnderWay.value || refusals[name] !== undefined
}

/** Dismisses what the server said of the write of a row or form that did not go through. */
export function dismissRefusal(name: string): void {
  delete refusals[name]
}

/** How many writes failed and are not dismissed: the status bar counts them. */
export const refusedCount = computed(() => {
  return Object.keys(refusals).length
})

/** When the server wrote what a write sent: the first event it answers with. */
function writtenAt(written: unknown): string {
  const first = Array.isArray(written) ? (written[0] as { at?: unknown } | undefined) : undefined
  return typeof first?.at === 'string' ? first.at : new Date().toISOString()
}

/**
 * Sends one write. True when the server wrote it; else the refusal is kept for the row or form. Nothing is sent while
 * another write is under way or the server is not live. A write with no `receipt` leaves none: the form that sent it
 * closes.
 */
export async function sendWrite(
  target: WriteTarget,
  request: WriteRequest,
  receipt?: (at: string) => Receipt
): Promise<boolean> {
  if (writeUnderWay.value || connectionLost.value) {
    return false
  }
  delete refusals[target.name]
  writeUnderWay.value = target
  try {
    const written = await postWrite(request.path, request.body)
    if (receipt) {
      recordReceipt(target, receipt(writtenAt(written)))
    }
    refreshSiteFacts()
    return true
  } catch (thrown) {
    recordRefusal(target, thrown)
    return false
  } finally {
    writeUnderWay.value = undefined
  }
}

function recordReceipt(target: WriteTarget, receipt: Receipt): void {
  receipts[target.name] = receipt
  lastReceiptLabel.value = target.label
}

/** Keeps why a write failed; the server is asked again, unless it refused the token. */
function recordRefusal(target: WriteTarget, thrown: unknown): void {
  refusals[target.name] = refusalOf(thrown, target)
  if (thrown instanceof ApiError && thrown.isRestarted) {
    markServerRestarted()
  } else {
    refreshSiteFacts()
  }
}

/**
 * A refusal goes with the thing it is about: when the thing is no longer open, the pane that showed it is gone. A
 * form's (its name has a `/`, as its draft's) goes with the form, which dismisses it.
 */
watch(siteFacts, (facts) => {
  if (!facts) {
    return
  }
  const open = new Set(inboxRowNames(facts))
  for (const name of Object.keys(refusals)) {
    if (!open.has(name) && !name.includes('/')) {
      delete refusals[name]
    }
  }
})

/** A receipt is of the row it was left on: it goes when the owner selects another row, of any place. */
watch(selectedName, (_, before) => {
  delete receipts[before]
})
