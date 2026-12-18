<script setup lang="ts">
/**
 * The selected law read whole: its sentence, what is open about it, when it holds and the check, when it does not,
 * what a breach breaks, how it is kept. A law standing can be changed (`c`) and repealed (`Shift R`): each puts a
 * form in the pane and sends nothing. What settles a doubt or a breach is the Inbox's, shown here as there.
 */
import KeyCap from './KeyCap.vue'
import MatterActions from './MatterActions.vue'
import type { SiteLaw } from '../../../src/server/siteFacts'
import { clockTime } from '../utils/times'
import { computed } from 'vue'
import { doubtsOf } from '../utils/lawRows'
import { isLawStanding } from '../utils/lawRows'
import { matterRowsOfLaw } from '../stores/inboxState'
import { selectedRow } from '../stores/lawState'
import { openLawForm } from '../stores/lawFormState'
import { questionRowName } from '../utils/questionNames'
import { receipts } from '../stores/writeState'
import { selectName } from '../stores/placeState'
import { shortWorkOrTaskName } from '../utils/workNames'
import { siteFacts } from '../stores/siteData'
import { useKeys } from '../composables/useKeys'
import { whoWords } from '../utils/settlements'

const selectedLaw = computed(() => {
  return selectedRow.value?.law
})

const isStanding = computed(() => {
  return isLawStanding(selectedLaw.value)
})

const receipt = computed(() => {
  return selectedLaw.value && selectedRow.value ? receipts[selectedRow.value.label] : undefined
})

const doubts = computed(() => {
  return doubtsOf(selectedLaw.value)
})

const breaches = computed(() => {
  return selectedLaw.value?.open.filter((event) => {
    return event.type === 'law-broken'
  })
})

const proposals = computed(() => {
  return selectedLaw.value?.open.filter((event) => {
    return event.type === 'law-proposal'
  })
})

/** The doubts and breaches of the law as the Inbox settles them. */
const matters = computed(() => {
  return matterRowsOfLaw(selectedLaw.value?.number)
})

const keptByWords = computed(() => {
  const enforced = selectedLaw.value?.enforced
  return enforced ? keptByWordsOf(enforced) : ''
})

/** How a law is kept: `the reader`, `a reminder from <hook>`, `a refusal in <command>`. */
function keptByWordsOf(enforced: SiteLaw['enforced']): string {
  if (enforced.by === 'reader') {
    return 'the reader'
  }
  const kept = enforced.by === 'reminder' ? 'a reminder' : 'a refusal'
  const where = enforced.by === 'reminder' ? 'from' : 'in'
  return enforced.through ? `${kept} ${where} ${enforced.through}` : kept
}

function situationWhat(name: string): string {
  return siteFacts.value?.situations[name]?.what ?? name
}

function raisedByWords(event: {
  readonly by: string
  readonly work?: string | undefined
  readonly task?: string | undefined
}): string {
  const work = shortWorkOrTaskName(event.work ?? event.task)
  return `Raised by ${whoWords(event.by)}${work ? ` of ${work}` : ''}.`
}

/** Puts the form of a standing law in the pane: a change or a repeal of it. */
function openFormOfStandingLaw(kind: 'change' | 'repeal'): boolean {
  if (!isStanding.value || !selectedLaw.value) {
    return false
  }
  openLawForm(kind, selectedLaw.value.number)
  return true
}

function openChangeForm(): boolean {
  return openFormOfStandingLaw('change')
}

function openRepealForm(): boolean {
  return openFormOfStandingLaw('repeal')
}

useKeys('selectedThing', { change: openChangeForm, repeal: openRepealForm })
</script>

<template>
  <div v-if="!selectedLaw || !selectedRow" class="pb">
    <p class="meta">Nothing is selected: the book shows no row.</p>
  </div>
  <template v-else>
    <div class="ph">
      <span class="ref">{{ selectedRow.label }}</span>
      <span :class="['pill', `p-${selectedRow.severity.tone}`]">{{ selectedRow.severity.text }}</span>
      <span v-if="selectedLaw.repealed" class="pill p-idle">repealed {{ selectedLaw.repealed.on }}</span>
      <span v-for="event in breaches" :key="event.id" class="pill p-err"
        ><span class="dot"></span>broken since {{ clockTime(event.at) }}</span
      >
      <span v-for="event in doubts" :key="event.id" class="pill p-doubt"
        ><span class="dot"></span>in doubt since {{ clockTime(event.at) }}</span
      >
    </div>
    <div class="pb">
      <p class="q">{{ selectedLaw.law }}</p>
      <div v-if="receipt" class="banner p-done" role="status">
        <span>
          <b>{{ receipt }}</b> Claude hears of it with your next chat message; it is in Activity.
        </span>
      </div>
      <div v-if="selectedLaw.repealed" class="banner p-quiet">
        <span>
          <b>Repealed {{ selectedLaw.repealed.on }}.</b> {{ selectedLaw.repealed.why }}
        </span>
      </div>
      <div v-for="event in doubts" :key="event.id" class="banner p-doubt">
        <span> {{ event.missing }} Claude goes by judgment until you decide. {{ raisedByWords(event) }} </span>
      </div>
      <div v-for="event in breaches" :key="event.id" class="banner p-err">
        <span> <b>Broken:</b> {{ event.what }} Done about it: {{ event.done }} {{ raisedByWords(event) }} </span>
      </div>
      <div v-for="event in proposals" :key="event.id" class="banner p-attn">
        <span class="grow">
          <b>{{ event.change === 'repeal' ? 'Its repeal' : 'A change' }} is proposed:</b> {{ event.text }}
        </span>
        <button class="link" type="button" @click="selectName(questionRowName(event))">Open it</button>
      </div>
      <dl class="dl">
        <template v-for="(one, index) in selectedLaw.when" :key="`when-${index}`">
          <dt>When</dt>
          <dd>
            {{ situationWhat(one.when) }} <span class="meta">{{ one.reason }}</span>
          </dd>
          <dt>Check</dt>
          <dd>{{ one.check }}</dd>
        </template>
        <template v-for="(one, index) in selectedLaw.unless" :key="`unless-${index}`">
          <dt>Unless</dt>
          <dd>
            {{ situationWhat(one.when) }} <span v-if="one.reason" class="meta">{{ one.reason }}</span>
          </dd>
        </template>
        <dt>If broken</dt>
        <dd>{{ selectedLaw.consequence }}</dd>
        <dt>Kept by</dt>
        <dd>{{ keptByWords }}</dd>
        <dt>Made</dt>
        <dd>{{ selectedLaw.made }}</dd>
      </dl>
      <MatterActions v-for="row in matters" :key="row.name" :row="row" />
      <div v-if="isStanding" class="row wrap">
        <button class="btn" type="button" @click="openChangeForm">
          Change <KeyCap scope="selectedThing" action="change" />
        </button>
        <button class="btn gh" type="button" @click="openRepealForm">
          Repeal <KeyCap scope="selectedThing" action="repeal" />
        </button>
      </div>
    </div>
  </template>
</template>
