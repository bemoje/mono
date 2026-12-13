<script setup lang="ts">
import { CHIPS } from '../stores/inboxState'
import FilterField from './FilterField.vue'
import { activeChip } from '../stores/inboxState'
import { chipCounts } from '../stores/inboxState'
import { selectNextChip } from '../stores/inboxState'
import { setChip } from '../stores/inboxState'
import { setWords } from '../stores/inboxState'
import { useKeys } from '../composables/useKeys'
import { filterWords } from '../stores/inboxState'

/** The chips of the Inbox and its filter. */
function countOf(id: string): number {
  return (
    {
      '': chipCounts.value.get('') ?? 0,
      'needs': chipCounts.value.get('needs') ?? 0,
      'work': chipCounts.value.get('work') ?? 0,
      'pieces': chipCounts.value.get('pieces') ?? 0,
    }[id] ?? 0
  )
}

function toneOf(id: string): string {
  return id === ''
    ? 'mono c-idle'
    : id === 'needs' && (chipCounts.value.get('needs') ?? 0) > 0
      ? 'mono c-attn'
      : 'mono'
}

useKeys('list', { nextChip: selectNextChip })
</script>

<template>
  <div class="tools">
    <button
      v-for="each in CHIPS"
      :key="each.id"
      type="button"
      :class="['chip', { on: activeChip === each.id }]"
      :aria-pressed="activeChip === each.id"
      @click="setChip(each.id)">
      {{ each.label }} <span :class="toneOf(each.id)">{{ countOf(each.id) }}</span>
    </button>
    <span class="grow"></span>
    <FilterField verb="filter" :words="filterWords" @change="setWords" />
  </div>
</template>
