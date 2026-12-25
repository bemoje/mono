<script setup lang="ts">
/** The chips of Activity (by kind; only Decisions is counted), the work or task to narrow to, and `/` to find words in the log. */
import type { ActivityChip } from '../stores/activityState'
import { CHIPS } from '../stores/activityState'
import ChipBar from './ChipBar.vue'
import FilterField from './FilterField.vue'
import { NO_WORK_FILTER } from '../stores/activityState'
import { activeChip } from '../stores/activityState'
import { computed } from 'vue'
import { chipCounts } from '../stores/activityState'
import { workFilter } from '../stores/activityState'
import { workOrTaskNameOf } from '../utils/workNames'
import { setChip } from '../stores/activityState'
import { setWorkFilter } from '../stores/activityState'
import { setWords } from '../stores/activityState'
import { siteFacts } from '../stores/siteData'
import { filterWords } from '../stores/activityState'

const works = computed(() => {
  return [...(siteFacts.value?.works ?? []), ...(siteFacts.value?.tasks ?? [])].map((one) => {
    return { handle: one.handle, label: `${workOrTaskNameOf(one)} ${one.title}` }
  })
})

function countClassOf(id: ActivityChip): string | undefined {
  return id === 'decision' ? 'mono c-idle' : undefined
}

function pickWork(event: Event): void {
  // The cast holds because the listener is the select's own
  setWorkFilter((event.target as HTMLSelectElement).value)
}
</script>

<template>
  <div class="tools">
    <ChipBar
      :chips="CHIPS"
      :active="activeChip"
      :counts="chipCounts"
      :count-class-of="countClassOf"
      @choose="setChip" />
    <span class="grow"></span>
    <span :class="['chip pick', { on: workFilter }]">
      <select aria-label="Show one work or task" :value="workFilter" @change="pickWork">
        <option value="">Every work and task</option>
        <option v-for="each in works" :key="each.handle" :value="each.handle">{{ each.label }}</option>
        <option :value="NO_WORK_FILTER">No work or task</option>
      </select>
      <span aria-hidden="true">&#9662;</span>
    </span>
    <FilterField verb="find" :words="filterWords" @change="setWords" />
  </div>
</template>
