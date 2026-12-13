<script setup lang="ts">
import type { InboxRow } from '../utils/inboxRows'
import type { Receipt } from '../stores/writeState'
import { ago } from '../utils/times'
import { computed } from 'vue'
import { keyLabelOf } from '../utils/keyLabels'
import { matterDetailOf } from '../utils/matterDetails'
import { nowMs } from '../stores/siteData'
import { pieceOfPlace } from '../utils/pieceNames'
import { siteFacts } from '../stores/siteData'

/**
 * A thing other than a question that waits on the owner or is put off, a law proposal, a doubt, a breach, and a line
 * of the order, read. The slot `actions` is where what the owner can do about it goes.
 */
const props = defineProps<{ row: InboxRow; receipt?: Receipt }>()

const COPY_KEY = keyLabelOf('list', 'copy')

const detail = computed(() => {
  return matterDetailOf(props.row, siteFacts.value)
})

const piece = computed(() => {
  return siteFacts.value ? pieceOfPlace(props.row.pieceName, siteFacts.value) : undefined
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
        {{ row.name }} <span class="meta">{{ COPY_KEY }} copies {{ row.label }}</span>
      </dd>
    </dl>
  </div>
</template>
