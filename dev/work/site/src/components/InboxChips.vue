<script setup lang="ts">
/** The chips of the Inbox and its filter. */
import { INBOX_CHIPS } from '../utils/inboxRows'
import ChipBar from './ChipBar.vue'
import FilterField from './FilterField.vue'
import type { InboxChip } from '../utils/inboxRows'
import { activeChip } from '../stores/inboxState'
import { chipCounts } from '../stores/inboxState'
import { setChip } from '../stores/inboxState'
import { setWords } from '../stores/inboxState'
import { filterWords } from '../stores/inboxState'

/** Needs you is marked while anything waits on the owner. */
function countClassOf(id: InboxChip): string {
  if (id === '') {
    return 'mono c-idle'
  }
  const isWaiting = id === 'needs' && (chipCounts.value.get('needs') ?? 0) > 0
  return isWaiting ? 'mono c-attn' : 'mono'
}
</script>

<template>
  <div class="tools">
    <ChipBar
      :chips="INBOX_CHIPS"
      :active="activeChip"
      :counts="chipCounts"
      :count-class-of="countClassOf"
      @choose="setChip" />
    <span class="grow"></span>
    <FilterField verb="filter" :words="filterWords" @change="setWords" />
  </div>
</template>
