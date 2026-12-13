<script setup lang="ts">
import type { InboxRow } from '../utils/inboxRows'
import type { Receipt } from '../stores/writeState'
import { ago } from '../utils/times'
import { clockTime } from '../utils/times'
import { computed } from 'vue'
import { nowMs } from '../stores/siteData'
import { shortPieceName } from '../utils/pieceNames'
import { siteFacts } from '../stores/siteData'
import { whoWords } from '../utils/settlements'

/**
 * A thing other than a question that waits on the owner or is put off, a law proposal, a doubt, a breach, and a line
 * of the order, read. The slot `actions` is where what the owner can do about it goes.
 */
const props = defineProps<{ row: InboxRow; receipt?: Receipt }>()

type Fact = readonly [name: string, value: string]
type Detail = { readonly headline: string; readonly notes: readonly string[]; readonly facts: readonly Fact[] }

function recorded(event: { readonly at: string; readonly by: string }): Fact {
  return ['Recorded', `${clockTime(event.at)} by ${whoWords(event.by)}`]
}

const detail = computed((): Detail => {
  const { thing } = props.row
  if (thing.kind === 'proposal') {
    const { event } = thing
    const law: Fact[] = event.law === undefined ? [] : [['Law', `LAW-${event.law}`]]
    return { headline: event.text, notes: [event.reason], facts: [...law, recorded(event)] }
  }
  if (thing.kind === 'doubt' || thing.kind === 'breach') {
    const law = siteFacts.value?.laws.find((one) => {
      return one.number === thing.event.law
    })
    const notes =
      thing.kind === 'doubt'
        ? [`What is missing: ${thing.event.missing}`]
        : [`What happened: ${thing.event.what}`, `Done about it: ${thing.event.done}`]
    const named = law ? `${props.row.label}, ${law.severity}` : props.row.label
    return { headline: law?.law ?? props.row.title, notes, facts: [['Law', named], recorded(thing.event)] }
  }
  if (thing.kind === 'putOff') {
    return {
      headline: thing.event.what,
      notes: [`Put off until ${thing.event.until}.`],
      facts: [recorded(thing.event)],
    }
  }
  if (thing.kind === 'line') {
    return {
      headline: thing.line.text,
      notes: [`Line ${thing.n} of your order. No plan holds it yet.`],
      facts: [['Order set', clockTime(thing.at)]],
    }
  }
  return { headline: props.row.title, notes: [], facts: [] }
})

const piece = computed(() => {
  return siteFacts.value?.pieces.find((one) => {
    return shortPieceName(one.handle) === props.row.pieceName
  })
})
</script>

<template>
  <div class="ph">
    <span class="ref">{{ row.label }}</span>
    <span v-if="receipt" class="pill p-done"><span class="dot"></span>{{ receipt.pill }}</span>
    <span v-else :class="['pill', `p-${row.tone}`]"><span :class="row.mark"></span>{{ row.pill }}</span>
    <span class="meta push">{{ ago(nowMs, row.at) }}</span>
  </div>
  <div class="pb">
    <p :class="['q', { done: receipt }]">{{ detail.headline }}</p>
    <p v-for="note in detail.notes" :key="note" class="ink2">{{ note }}</p>
    <slot name="actions"></slot>
    <hr class="sep" />
    <dl class="dl">
      <template v-if="piece">
        <dt>Piece</dt>
        <dd>
          <span class="ref">{{ row.pieceName }}</span> {{ piece.title }}
        </dd>
      </template>
      <template v-for="[name, value] in detail.facts" :key="name">
        <dt>{{ name }}</dt>
        <dd>{{ value }}</dd>
      </template>
      <dt>Id</dt>
      <dd class="mono">
        {{ row.name }} <span class="meta">y copies {{ row.label }}</span>
      </dd>
    </dl>
  </div>
</template>
