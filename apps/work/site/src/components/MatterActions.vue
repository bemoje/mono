<script setup lang="ts">
import type { InboxRow } from '../utils/inboxRows'
import type { Settling } from '../stores/inboxState'
import { clockTime } from '../utils/times'
import { computed } from 'vue'
import { focusList } from '../utils/focusList'
import { connectionLost } from '../stores/siteData'
import { receipts } from '../stores/writeState'
import { refusals } from '../stores/writeState'
import { sendWrite } from '../stores/writeState'
import { writeUnderWay } from '../stores/writeState'
import { clearSettling } from '../stores/inboxState'
import { setSettling } from '../stores/inboxState'
import { settling } from '../stores/inboxState'
import { useKeys } from '../composables/useKeys'

/**
 * What the owner does with a put-off thing, a law in doubt and a law broken: a put-off thing is done or dropped,
 * a doubt still holds, a breach is done. A choice is put in front of the owner and only Ctrl Enter confirms it,
 * so a stray key writes nothing; Esc takes it back.
 */
const props = defineProps<{ row: InboxRow }>()

type Offer = {
  readonly id: Settling
  readonly label: string
  readonly key: string
  readonly ask: string
  readonly how: 'done' | 'dropped'
  readonly answer?: string
}

const OFFERS: Readonly<Record<string, readonly Offer[]>> = {
  putOff: [
    { id: 'done', label: 'Done', key: 'Shift D', ask: 'Mark it done?', how: 'done' },
    { id: 'dropped', label: 'Drop it', key: 'Shift X', ask: 'Drop it?', how: 'dropped' },
  ],
  doubt: [
    {
      id: 'holds',
      label: 'It still holds',
      key: 'h',
      ask: 'Record that the law still holds?',
      how: 'done',
      answer: 'it still holds',
    },
  ],
}

const offers = computed(() => {
  return OFFERS[props.row.thing.kind] ?? []
})

const isBreach = computed(() => {
  return props.row.thing.kind === 'breach'
})

const chosen = computed(() => {
  return offers.value.find((offer) => {
    return offer.id === settling[props.row.name]
  })
})

const refusal = computed(() => {
  return refusals[props.row.name]
})

const receipt = computed(() => {
  return receipts[props.row.name]
})

const isFrozen = computed(() => {
  return Boolean(writeUnderWay.value) || Boolean(refusal.value)
})

const isMine = computed(() => {
  return writeUnderWay.value?.name === props.row.name
})

const canConfirm = computed(() => {
  return !isFrozen.value && !connectionLost.value && (isBreach.value || Boolean(chosen.value))
})

function offer(id: Settling): boolean {
  const known = offers.value.some((one) => {
    return one.id === id
  })
  if (known && !isFrozen.value) {
    setSettling(props.row.name, id)
  }
  return known
}

function dismiss(): void {
  delete refusals[props.row.name]
}

async function confirm(): Promise<void> {
  const { name, label } = props.row
  const { how, answer } = chosen.value ?? { how: 'done' as const }
  const words = how === 'done' ? 'done' : 'dropped'
  const target = { name, label, kind: 'settle' } as const
  const written = await sendWrite(
    target,
    { path: '/api/events', body: { type: 'settled', event: name, how, ...(answer ? { answer } : {}) } },
    (at) => {
      return { at, pill: `${words} ${clockTime(at)}`, said: answer ?? words }
    }
  )
  if (written) {
    clearSettling(name)
    focusList()
  }
}

useKeys('selectedThing', {
  done: () => {
    if (!canConfirm.value) {
      return false
    }
    void confirm()
    return true
  },
  stillHolds: () => {
    return offer('holds')
  },
  putOffDone: () => {
    return offer('done')
  },
  putOffDropped: () => {
    return offer('dropped')
  },
})

/** Esc takes a choice back, or dismisses a refusal: the key `answering` has for it. */
useKeys('answering', {
  unchoose: () => {
    if (refusal.value) {
      dismiss()
      return true
    }
    if (isFrozen.value || !chosen.value) {
      return false
    }
    clearSettling(props.row.name)
    return true
  },
})
</script>

<template>
  <template v-if="receipt">
    <div class="code">{{ receipt.said }}</div>
    <p class="meta">
      Claude hears of it with your next chat message. The row leaves Needs you; it stays in the piece's story and
      in Activity.
    </p>
  </template>
  <template v-else-if="offers.length || isBreach">
    <div v-if="refusal" class="banner p-err" role="alert">
      <svg
        viewBox="0 0 24 24"
        width="14"
        height="14"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        aria-hidden="true">
        <circle cx="12" cy="12" r="9"></circle>
        <path d="M12 8v5M12 16.5v.5"></path>
      </svg>
      <span>
        <b>{{ refusal.head }}</b> {{ refusal.reason }}
      </span>
    </div>
    <div v-else-if="connectionLost" class="banner p-quiet" role="status">
      <span> <b>Not live.</b> Nothing can be sent until the server is back. </span>
    </div>
    <div v-else-if="chosen" class="banner p-attn" role="status">
      <span>
        <b>{{ chosen.ask }}</b> Ctrl Enter confirms, Esc takes it back.
      </span>
    </div>
    <div class="row">
      <button
        v-for="one in offers"
        :key="one.id"
        :class="['btn', { sel: one.id === chosen?.id }]"
        type="button"
        :aria-pressed="one.id === chosen?.id"
        :disabled="isFrozen"
        @click="offer(one.id)">
        {{ one.label }} <span class="kbd">{{ one.key }}</span>
      </button>
      <button v-if="refusal" class="btn gh" type="button" @click="dismiss">
        Dismiss <span class="kbd">Esc</span>
      </button>
      <button
        v-else-if="chosen || isBreach"
        class="btn pri"
        type="button"
        :disabled="!canConfirm"
        @click="confirm">
        {{ isMine ? 'Sending' : chosen ? 'Confirm' : 'Done' }} <span class="kbd">Ctrl Enter</span>
      </button>
    </div>
  </template>
</template>
