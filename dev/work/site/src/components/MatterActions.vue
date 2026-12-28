<script setup lang="ts">
import type { ActionOf } from '../utils/keyTable'
import type { InboxRow } from '../utils/inboxRows'
import type { InboxThing } from '../utils/inboxRows'
import KeyCap from './KeyCap.vue'
import type { Settling } from '../stores/inboxState'
import WriteBanner from './WriteBanner.vue'
import { computed } from 'vue'
import { dismissRefusal } from '../stores/writeState'
import { focusList } from '../utils/focusList'
import { ago } from '../utils/times'
import { connectionLost } from '../stores/siteData'
import { nowMs } from '../stores/siteData'
import { siteFacts } from '../stores/siteData'
import { isWriteFrozen } from '../stores/writeState'
import { isWriteUnderWay } from '../stores/writeState'
import { keyLabelOf } from '../utils/keyLabels'
import { refusals } from '../stores/writeState'
import { sendWrite } from '../stores/writeState'
import { clearSettling } from '../stores/inboxState'
import { setSettling } from '../stores/inboxState'
import { settling } from '../stores/inboxState'
import { useKeys } from '../composables/useKeys'

/**
 * What the owner does with a thing left open, a law in doubt and a law broken: a thing left open is done, dropped, or
 * asked of Claude as a task or a work; a doubt still holds, a breach is done. A choice is put in front of the owner
 * and only Ctrl Enter confirms it, so a stray key writes nothing; Esc takes it back.
 *
 * To start a thing is a `decision` of the owner, which Claude hears of as of any write: the thing stays open until
 * Claude settles it.
 */
const props = defineProps<{ row: InboxRow }>()

type StartAs = 'task' | 'work'
type Offer = {
  readonly id: Settling
  readonly label: string
  readonly keyAction: ActionOf<'selectedThing'>
  readonly ask: string
} & ({ readonly how: 'done' | 'dropped'; readonly answer?: string } | { readonly startAs: StartAs })

/** The `why` of the decision that asks Claude to start a thing left open: it names the thing, then what as. */
const START_WHY = 'Asked on the site: start the thing left open'

const OFFERS: Partial<Record<InboxThing['kind'], readonly Offer[]>> = {
  leftOpen: [
    { id: 'done', label: 'Done', keyAction: 'leftOpenDone', ask: 'Mark it done?', how: 'done' },
    { id: 'dropped', label: 'Drop it', keyAction: 'leftOpenDropped', ask: 'Drop it?', how: 'dropped' },
    {
      id: 'task',
      label: 'Start as task',
      keyAction: 'leftOpenTask',
      ask: 'Ask Claude to start it as a task?',
      startAs: 'task',
    },
    {
      id: 'work',
      label: 'Start as work',
      keyAction: 'leftOpenWork',
      ask: 'Ask Claude to start it as a work?',
      startAs: 'work',
    },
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

/** The owner's newest asking to start this thing, when there is one: what as, and how long ago. */
const startAsked = computed(() => {
  const why = `${START_WHY} ${props.row.name} as a `
  const asked = siteFacts.value?.events.findLast((event) => {
    return event.type === 'decision' && event.by === 'owner' && event.why.startsWith(why)
  })
  return asked?.type === 'decision'
    ? { startAs: asked.why.slice(why.length), ago: ago(nowMs.value, asked.at) }
    : undefined
})

const refusal = computed(() => {
  return refusals[props.row.name]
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
  if (known && !isFrozen.value && !isAskedAlready(id)) {
    setSettling(props.row.name, id)
  }
  return known
}

/** Whether the offer is to start the thing, and the owner asked for that before: it is asked once. */
function isAskedAlready(id: Settling): boolean {
  return Boolean(startAsked.value) && (id === 'task' || id === 'work')
}

function settlementOf(offer: Offer | undefined): Record<string, string> {
  const { how, answer } = offer && 'how' in offer ? offer : { how: 'done' as const }
  return { type: 'settled', event: props.row.name, how, ...(answer ? { answer } : {}) }
}

function startDecisionOf(startAs: StartAs): Record<string, string> {
  const { name, title } = props.row
  return {
    type: 'decision',
    who: 'owner',
    what: `Start as a ${startAs}: ${title}`,
    why: `${START_WHY} ${name} as a ${startAs}`,
  }
}

async function sendSettlement(): Promise<void> {
  const { name, label } = props.row
  const offer = chosen.value
  const isStart = offer !== undefined && 'startAs' in offer
  const written = await sendWrite(
    { name, label, kind: isStart ? 'record' : 'settle' },
    { path: '/api/events', body: isStart ? startDecisionOf(offer.startAs) : settlementOf(offer) }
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
  leftOpenDone: () => {
    return chooseOffer('done')
  },
  leftOpenDropped: () => {
    return chooseOffer('dropped')
  },
  leftOpenTask: () => {
    return chooseOffer('task')
  },
  leftOpenWork: () => {
    return chooseOffer('work')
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
  <template v-if="offers.length || isBreach">
    <WriteBanner :refusal="refusal" />
    <div v-if="isAsking" class="banner p-attn" role="status">
      <span>
        <b>{{ chosen?.ask }}</b> {{ CONFIRM_KEY }} confirms, {{ TAKE_BACK_KEY }} takes it back.
      </span>
    </div>
    <div v-if="startAsked" class="banner" role="status">
      <span>
        Asked {{ startAsked.ago }} to start it as a {{ startAsked.startAs }}. Claude hears of it with your next
        chat message; it is in Activity.
      </span>
    </div>
    <div class="row">
      <button
        v-for="one in offers"
        :key="one.id"
        :class="['btn', { sel: one.id === chosen?.id }]"
        type="button"
        :aria-pressed="one.id === chosen?.id"
        :disabled="isFrozen || isAskedAlready(one.id)"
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
