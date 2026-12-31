<script setup lang="ts">
import type { ActionOf } from '../utils/keyTable'
import KeyCap from './KeyCap.vue'
import type { SiteLink } from '../../../src/server/siteTypes'
import WriteBanner from './WriteBanner.vue'
import { computed } from 'vue'
import { connectionLost } from '../stores/shellData'
import { dismissRefusal } from '../stores/writeState'
import { hrefOf } from '../stores/placeState'
import { isWriteFrozen } from '../stores/writeState'
import { isWriteUnderWay } from '../stores/writeState'
import { keyLabelOf } from '../utils/keyLabels'
import { nowMs } from '../stores/shellData'
import { ref } from 'vue'
import { refusals } from '../stores/writeState'
import { sendWrite } from '../stores/writeState'
import { timeText } from '../utils/times'
import { useKeys } from '../composables/useKeys'
import { useTemplateRef } from 'vue'

// A choice is put in front of the owner and only Ctrl Enter confirms it, so a
// stray key writes nothing; Esc takes it back. To start a thing is asked once,
// and the thing stays open until Claude settles it.
const props = defineProps<{
  /** Something put off, blocked or found; a law in doubt; a law broken. */
  kind: 'leftOpen' | 'doubt' | 'breach'
  /** The id of the event that is settled. */
  id: string
  startAskedAt?: string
  /** The works opened from it. */
  startedAs?: readonly SiteLink[]
  /** Its keys act wherever the focus is, not only on it. */
  keysAnywhere?: boolean
}>()

type OfferId = 'done' | 'dropped' | 'work' | 'holds'
type Offer = {
  readonly id: OfferId
  readonly label: string
  readonly keyAction: ActionOf<'selectedThing'>
  readonly ask: string
}

const OFFERS: Readonly<Record<'leftOpen' | 'doubt' | 'breach', readonly Offer[]>> = {
  leftOpen: [
    { id: 'done', label: 'Done', keyAction: 'leftOpenDone', ask: 'Mark it done?' },
    { id: 'dropped', label: 'Drop it', keyAction: 'leftOpenDropped', ask: 'Drop it?' },
    { id: 'work', label: 'Start as a work', keyAction: 'leftOpenWork', ask: 'Ask Claude to start it as a work?' },
  ],
  doubt: [
    { id: 'holds', label: 'It still holds', keyAction: 'stillHolds', ask: 'Record that the law still holds?' },
  ],
  breach: [],
}

const LABEL_OF_KIND = { leftOpen: 'It', doubt: 'The doubt', breach: 'The breach' } as const
const CONFIRM_KEY = keyLabelOf('selectedThing', 'done')
const TAKE_BACK_KEY = keyLabelOf('answering', 'unchoose')

const root = useTemplateRef<HTMLElement>('root')
const chosenId = ref<OfferId>()

// One asked to be started, or started, is not offered to start again
const offers = computed(() => {
  const isStartTaken = Boolean(props.startAskedAt) || Boolean(props.startedAs?.length)
  return OFFERS[props.kind].filter((offer) => {
    return offer.id !== 'work' || !isStartTaken
  })
})

const chosen = computed(() => {
  return offers.value.find((offer) => {
    return offer.id === chosenId.value
  })
})

const refusal = computed(() => {
  return refusals[props.id]
})

const isFrozen = computed(() => {
  return isWriteFrozen(props.id)
})

const canConfirm = computed(() => {
  return !isFrozen.value && !connectionLost.value && (props.kind === 'breach' || Boolean(chosen.value))
})

const confirmWords = computed(() => {
  if (isWriteUnderWay(props.id)) {
    return 'Sending'
  }
  return chosen.value ? 'Confirm' : 'Done'
})

function chooseOffer(id: OfferId): boolean {
  const isOffered = offers.value.some((one) => {
    return one.id === id
  })
  if (isOffered && !isFrozen.value) {
    chosenId.value = id
  }
  return isOffered
}

function writeOf(offer: OfferId | undefined) {
  if (offer === 'work') {
    return { kind: 'start', path: '/api/start', body: { item: props.id } } as const
  }
  const how = offer === 'dropped' ? 'dropped' : 'done'
  const answer = offer === 'holds' ? { answer: 'it still holds' } : {}
  const body = { type: 'settled', event: props.id, how, ...answer }
  return { kind: 'settle', path: '/api/events', body } as const
}

async function sendChoice(): Promise<void> {
  const { kind, path, body } = writeOf(chosen.value?.id)
  if (await sendWrite({ name: props.id, label: LABEL_OF_KIND[props.kind], kind }, { path, body })) {
    chosenId.value = undefined
  }
}

function hasKeys(): boolean {
  return Boolean(props.keysAnywhere) || Boolean(root.value?.contains(document.activeElement))
}

useKeys(
  'selectedThing',
  {
    done: () => {
      if (!canConfirm.value) {
        return false
      }
      void sendChoice()
      return true
    },
    stillHolds: () => {
      return chooseOffer('holds')
    },
    leftOpenDone: () => {
      return chooseOffer('done')
    },
    leftOpenDropped: () => {
      return chooseOffer('dropped')
    },
    leftOpenWork: () => {
      return chooseOffer('work')
    },
  },
  hasKeys
)

// Esc takes a choice back, or dismisses a refusal, with the key that answering
// has for it.
useKeys(
  'answering',
  {
    unchoose: () => {
      if (refusal.value) {
        dismissRefusal(props.id)
        return true
      }
      if (isFrozen.value || !chosen.value) {
        return false
      }
      chosenId.value = undefined
      return true
    },
  },
  hasKeys
)
</script>

<template>
  <div ref="root" class="col tight settle">
    <WriteBanner :refusal="refusal" />
    <div v-if="chosen && !refusal && !connectionLost" class="banner p-attn" role="status">
      <span>
        <b>{{ chosen.ask }}</b> {{ CONFIRM_KEY }} confirms, {{ TAKE_BACK_KEY }} takes it back.
      </span>
    </div>
    <p v-if="startedAs?.length" class="meta">
      Started as
      <template v-for="work in startedAs" :key="work.name">
        <a class="mono link" :href="hrefOf('work', work.name)">{{ work.name }}</a>
        {{ ' ' }}
      </template>
    </p>
    <p v-else-if="startAskedAt" class="meta">
      Asked {{ timeText(nowMs, startAskedAt) }} to start it as a work: Claude hears of it with your next chat
      message.
    </p>
    <div class="row wrap">
      <button
        v-for="one in offers"
        :key="one.id"
        :class="['btn', 'small', { sel: one.id === chosen?.id }]"
        type="button"
        :aria-pressed="one.id === chosen?.id"
        :disabled="isFrozen"
        @click="chooseOffer(one.id)">
        {{ one.label }}
      </button>
      <button v-if="refusal" class="btn gh small" type="button" @click="dismissRefusal(id)">
        Dismiss <KeyCap scope="answering" action="unchoose" />
      </button>
      <button
        v-else-if="chosen || kind === 'breach'"
        class="btn pri small"
        type="button"
        :disabled="!canConfirm"
        @click="sendChoice">
        {{ confirmWords }} <KeyCap scope="selectedThing" action="done" />
      </button>
    </div>
  </div>
</template>
