<script setup lang="ts">
import type { ActionOf } from '../utils/keyTable'
import type { InboxRow } from '../utils/inboxRows'
import type { InboxThing } from '../utils/inboxRows'
import KeyCap from './KeyCap.vue'
import ReceiptNote from './ReceiptNote.vue'
import type { Settling } from '../stores/inboxState'
import WriteBanner from './WriteBanner.vue'
import { clockTime } from '../utils/times'
import { computed } from 'vue'
import { dismissRefusal } from '../stores/writeState'
import { focusList } from '../utils/focusList'
import { connectionLost } from '../stores/siteData'
import { isWriteFrozen } from '../stores/writeState'
import { isWriteUnderWay } from '../stores/writeState'
import { keyLabelOf } from '../utils/keyLabels'
import { receipts } from '../stores/writeState'
import { refusals } from '../stores/writeState'
import { sendWrite } from '../stores/writeState'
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
  readonly keyAction: ActionOf<'selectedThing'>
  readonly ask: string
  readonly how: 'done' | 'dropped'
  readonly answer?: string
}

const OFFERS: Partial<Record<InboxThing['kind'], readonly Offer[]>> = {
  putOff: [
    { id: 'done', label: 'Done', keyAction: 'putOffDone', ask: 'Mark it done?', how: 'done' },
    { id: 'dropped', label: 'Drop it', keyAction: 'putOffDropped', ask: 'Drop it?', how: 'dropped' },
  ],
  doubt: [
    {
      id: 'holds',
      label: 'It still holds',
      keyAction: 'stillHolds',
      ask: 'Record that the law still holds?',
      how: 'done',
      answer: 'it still holds',
    },
  ],
}

const CONFIRM_KEY = keyLabelOf('selectedThing', 'done')
const TAKE_BACK_KEY = keyLabelOf('answering', 'unchoose')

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
  return isWriteFrozen(props.row.name)
})

const isThisWriteUnderWay = computed(() => {
  return isWriteUnderWay(props.row.name)
})

const canConfirm = computed(() => {
  return !isFrozen.value && !connectionLost.value && (isBreach.value || Boolean(chosen.value))
})

/** The choice is asked about while nothing the server said, or its being away, stands in front of it. */
const isAsking = computed(() => {
  return Boolean(chosen.value) && !refusal.value && !connectionLost.value
})

const confirmWords = computed(() => {
  if (isThisWriteUnderWay.value) {
    return 'Sending'
  }
  return chosen.value ? 'Confirm' : 'Done'
})

function chooseOffer(id: Settling): boolean {
  const known = offers.value.some((one) => {
    return one.id === id
  })
  if (known && !isFrozen.value) {
    setSettling(props.row.name, id)
  }
  return known
}

async function sendSettlement(): Promise<void> {
  const { name, label } = props.row
  const { how, answer } = chosen.value ?? { how: 'done' as const }
  const target = { name, label, kind: 'settle' } as const
  const written = await sendWrite(
    target,
    { path: '/api/events', body: { type: 'settled', event: name, how, ...(answer ? { answer } : {}) } },
    (at) => {
      return { at, pill: `${how} ${clockTime(at)}`, said: answer ?? how }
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
    void sendSettlement()
    return true
  },
  stillHolds: () => {
    return chooseOffer('holds')
  },
  putOffDone: () => {
    return chooseOffer('done')
  },
  putOffDropped: () => {
    return chooseOffer('dropped')
  },
})

/** Esc takes a choice back, or dismisses a refusal: the key `answering` has for it. */
useKeys('answering', {
  unchoose: () => {
    if (refusal.value) {
      dismissRefusal(props.row.name)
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
  <ReceiptNote v-if="receipt" :receipt="receipt" />
  <template v-else-if="offers.length || isBreach">
    <WriteBanner :refusal="refusal" />
    <div v-if="isAsking" class="banner p-attn" role="status">
      <span>
        <b>{{ chosen?.ask }}</b> {{ CONFIRM_KEY }} confirms, {{ TAKE_BACK_KEY }} takes it back.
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
        @click="chooseOffer(one.id)">
        {{ one.label }} <KeyCap scope="selectedThing" :action="one.keyAction" />
      </button>
      <button v-if="refusal" class="btn gh" type="button" @click="dismissRefusal(row.name)">
        Dismiss <KeyCap scope="answering" action="unchoose" />
      </button>
      <button
        v-else-if="chosen || isBreach"
        class="btn pri"
        type="button"
        :disabled="!canConfirm"
        @click="sendSettlement">
        {{ confirmWords }} <KeyCap scope="selectedThing" action="done" />
      </button>
    </div>
  </template>
</template>
