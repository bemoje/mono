<script setup lang="ts">
import { CHIPS } from '../stores/inboxState'
import FilterField from './FilterField.vue'
import { chip } from '../stores/inboxState'
import { counts } from '../stores/inboxState'
import { nextChip } from '../stores/inboxState'
import { setChip } from '../stores/inboxState'
import { setWords } from '../stores/inboxState'
import { useKeys } from '../composables/useKeys'
import { words } from '../stores/inboxState'

/** The chips of the Inbox and its filter. */
function countOf(id: string): number {
  return (
    {
      '': counts.value.all,
      'needs': counts.value.needs,
      'work': counts.value.work,
      'pieces': counts.value.pieces,
    }[id] ?? 0
  )
}

function toneOf(id: string): string {
  return id === '' ? 'mono c-idle' : id === 'needs' && counts.value.needs > 0 ? 'mono c-attn' : 'mono'
}

useKeys('list', { nextChip })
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
