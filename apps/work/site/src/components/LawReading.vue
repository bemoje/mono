<script setup lang="ts">
import MatterActions from './MatterActions.vue'
import { clockTime } from '../utils/times'
import { computed } from 'vue'
import { selectedRow } from '../stores/lawState'
import { nowMs } from '../stores/siteData'
import { openLawForm } from '../stores/lawFormState'
import { receipts } from '../stores/writeState'
import { inboxRows } from '../utils/inboxRows'
import { selectName } from '../stores/placeState'
import { shortPieceName } from '../utils/pieceNames'
import { siteFacts } from '../stores/siteData'
import { useKeys } from '../composables/useKeys'
import { whoWords } from '../utils/settlements'

/**
 * The selected law read whole: its sentence, what is open about it, when it holds and the check, when it does not,
 * what a breach breaks, how it is kept. A law standing can be changed (`c`) and repealed (`Shift R`): each puts a
 * form in the pane and sends nothing. What settles a doubt or a breach is the Inbox's, shown here as there.
 */
const KEPT = { reader: 'the reader', reminder: 'a reminder', refusal: 'a refusal' } as const
const KEPT_IN = { reader: '', reminder: ' from ', refusal: ' in ' } as const

const law = computed(() => {
  return selectedRow.value?.law
})

const isStanding = computed(() => {
  return Boolean(law.value && !law.value.repealed)
})

const receipt = computed(() => {
  return law.value ? receipts[`LAW-${law.value.number}`] : undefined
})

const doubts = computed(() => {
  return law.value?.open.filter((event) => {
    return event.type === 'law-doubted'
  })
})

const breaches = computed(() => {
  return law.value?.open.filter((event) => {
    return event.type === 'law-broken'
  })
})

const proposals = computed(() => {
  return law.value?.open.filter((event) => {
    return event.type === 'law-proposal'
  })
})

/** The doubts and breaches of the law as the Inbox settles them. */
const matters = computed(() => {
  const number = law.value?.number
  return siteFacts.value
    ? inboxRows(siteFacts.value, nowMs.value).filter((row) => {
        const { thing } = row
        return (thing.kind === 'doubt' || thing.kind === 'breach') && thing.event.law === number
      })
    : []
})

const keptBy = computed(() => {
  const kept = law.value?.enforced
  return kept ? `${KEPT[kept.by]}${kept.through ? `${KEPT_IN[kept.by]}${kept.through}` : ''}` : ''
})

function whatOf(name: string): string {
  return siteFacts.value?.situations[name]?.what ?? name
}

function raisedBy(event: { readonly by: string; readonly work?: string | undefined }): string {
  const piece = shortPieceName(event.work)
  return `Raised by ${whoWords(event.by)}${piece ? ` of ${piece}` : ''}.`
}

function change(): boolean {
  if (!isStanding.value || !law.value) {
    return false
  }
  openLawForm('change', law.value.number)
  return true
}

function repeal(): boolean {
  if (!isStanding.value || !law.value) {
    return false
  }
  openLawForm('repeal', law.value.number)
  return true
}

useKeys('selectedThing', { change, repeal })
</script>

<template>
  <div v-if="!law" class="pb"><p class="meta">Nothing is selected: the book shows no row.</p></div>
  <template v-else>
    <div class="ph">
      <span class="ref">LAW-{{ law.number }}</span>
      <span :class="['pill', law.severity === 'IRREVERSIBLE' ? 'p-err' : 'p-idle']">{{
        law.severity.toLowerCase()
      }}</span>
      <span v-if="law.repealed" class="pill p-idle">repealed {{ law.repealed.on }}</span>
      <span v-for="event in breaches" :key="event.id" class="pill p-err"
        ><span class="dot"></span>broken since {{ clockTime(event.at) }}</span
      >
      <span v-for="event in doubts" :key="event.id" class="pill p-doubt"
        ><span class="dot"></span>in doubt since {{ clockTime(event.at) }}</span
      >
    </div>
    <div class="pb">
      <p class="q">{{ law.law }}</p>
      <div v-if="receipt" class="banner p-done" role="status">
        <span>
          <b>{{ receipt.said }}</b> Claude hears of it with your next chat message; it is in Activity.
        </span>
      </div>
      <div v-if="law.repealed" class="banner p-quiet">
        <span>
          <b>Repealed {{ law.repealed.on }}.</b> {{ law.repealed.why }}
        </span>
      </div>
      <div v-for="event in doubts" :key="event.id" class="banner p-doubt">
        <span> {{ event.missing }} Claude goes by judgment until you decide. {{ raisedBy(event) }} </span>
      </div>
      <div v-for="event in breaches" :key="event.id" class="banner p-err">
        <span> <b>Broken:</b> {{ event.what }} Done about it: {{ event.done }} {{ raisedBy(event) }} </span>
      </div>
      <div v-for="event in proposals" :key="event.id" class="banner p-attn">
        <span class="grow">
          <b>{{ event.change === 'repeal' ? 'Its repeal' : 'A change' }} is proposed:</b> {{ event.text }}
        </span>
        <button class="link" type="button" @click="selectName(event.q === undefined ? event.id : `Q${event.q}`)">
          Open it
        </button>
      </div>
      <dl class="dl">
        <template v-for="(one, index) in law.when" :key="`when-${index}`">
          <dt>When</dt>
          <dd>
            {{ whatOf(one.when) }} <span class="meta">{{ one.reason }}</span>
          </dd>
          <dt>Check</dt>
          <dd>{{ one.check }}</dd>
        </template>
        <template v-for="(one, index) in law.unless" :key="`unless-${index}`">
          <dt>Unless</dt>
          <dd>
            {{ whatOf(one.when) }} <span v-if="one.reason" class="meta">{{ one.reason }}</span>
          </dd>
        </template>
        <dt>If broken</dt>
        <dd>{{ law.consequence }}</dd>
        <dt>Kept by</dt>
        <dd>{{ keptBy }}</dd>
        <dt>Made</dt>
        <dd>{{ law.made }}</dd>
      </dl>
      <MatterActions v-for="row in matters" :key="row.name" :row="row" />
      <div v-if="isStanding" class="row wrap">
        <button class="btn" type="button" @click="change">Change <span class="kbd">c</span></button>
        <button class="btn gh" type="button" @click="repeal">Repeal <span class="kbd">Shift R</span></button>
      </div>
    </div>
  </template>
</template>
