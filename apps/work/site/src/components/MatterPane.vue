<script setup lang="ts">
import type { InboxRow } from '../utils/inboxRows'
import { ago } from '../utils/times'
import { computed } from 'vue'
import { keyLabelOf } from '../utils/keyLabels'
import { matterDetailOf } from '../utils/matterDetails'
import { nowMs } from '../stores/siteData'
import { workOrTaskOfPlace } from '../utils/workNames'
import { siteFacts } from '../stores/siteData'

/**
 * A thing other than a question that waits on the owner or is left open, a law proposal, a doubt, a breach, a thing put
 * off, blocked or found, read. The slot `actions` is where what the owner can do about it goes.
 */
const props = defineProps<{ row: InboxRow }>()

const COPY_KEY = keyLabelOf('list', 'copy')

const detail = computed(() => {
  return matterDetailOf(props.row, siteFacts.value)
})

const work = computed(() => {
  return siteFacts.value ? workOrTaskOfPlace(props.row.workName, siteFacts.value) : undefined
})
</script>

<template>
  <div class="ph">
    <span class="ref">{{ row.label }}</span>
    <span :class="['pill', `p-${row.tone}`]"><span :class="row.mark"></span>{{ row.pill }}</span>
    <span class="meta push">{{ ago(nowMs, row.at) }}</span>
  </div>
  <div class="pb">
    <p class="q">{{ detail.headline }}</p>
    <p v-for="note in detail.notes" :key="note" class="ink2">{{ note }}</p>
    <slot name="actions"></slot>
    <hr class="sep" />
    <dl class="dl">
      <template v-if="work">
        <dt>{{ work.kind === 'work' ? 'Work' : 'Task' }}</dt>
        <dd>
          <span class="ref">{{ row.workName }}</span> {{ work.title }}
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
