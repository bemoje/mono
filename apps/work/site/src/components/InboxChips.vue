<script setup lang="ts">
import { CHIPS } from '../stores/inboxState'
import FilterField from './FilterField.vue'
import { chip } from '../stores/inboxState'
import { chipCounts } from '../stores/inboxState'
import { selectNextChip } from '../stores/inboxState'
import { setChip } from '../stores/inboxState'
import { setWords } from '../stores/inboxState'
import { useKeys } from '../composables/useKeys'
import { words } from '../stores/inboxState'

/** The chips of the Inbox and its filter. */
function countOf(id: string): number {
  return (
    {
      '': chipCounts.value.all,
      'needs': chipCounts.value.needs,
      'work': chipCounts.value.work,
      'pieces': chipCounts.value.pieces,
    }[id] ?? 0
  )
}

function toneOf(id: string): string {
  return id === '' ? 'mono c-idle' : id === 'needs' && chipCounts.value.needs > 0 ? 'mono c-attn' : 'mono'
}

useKeys('list', { nextChip: selectNextChip })
</script>

<template>
  <div class="tools">
    <button
      v-for="each in CHIPS"
      :key="each.id"
      type="button"
      :class="['chip', { on: chip === each.id }]"
      :aria-pressed="chip === each.id"
      @click="setChip(each.id)">
      {{ each.label }} <span :class="toneOf(each.id)">{{ countOf(each.id) }}</span>
    </button>
    <span class="grow"></span>
    <FilterField verb="filter" :words="words" @change="setWords" />
  </div>
</template>
