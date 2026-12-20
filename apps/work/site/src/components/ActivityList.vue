<script setup lang="ts">
/**
 * The log by day, newest first, a table for each day under its heading; a row is an option of the shell's listbox.
 * It ends by saying how far back the data goes.
 */
import ActivityLine from './ActivityLine.vue'
import { allRows } from '../stores/activityState'
import { computed } from 'vue'
import { copyName } from '../stores/activityState'
import { selectedRow } from '../stores/activityState'
import { dayHeading } from '../utils/times'
import { goToWorkOrTask } from '../stores/placeState'
import { moveBy } from '../stores/activityState'
import { moveByGroup } from '../stores/activityState'
import { namedRow } from '../stores/activityState'
import { nowMs } from '../stores/siteData'
import { pinSelection } from '../stores/activityState'
import { selectedName } from '../stores/placeState'
import { shownRows } from '../stores/activityState'
import { useListKeys } from '../composables/useListKeys'
import { watch } from 'vue'
import { filterWords } from '../stores/activityState'

const days = computed(() => {
  const groups = Map.groupBy(shownRows.value, (row) => {
    return row.day
  })
  return [...groups.entries()].map(([day, rows]) => {
    return { day, heading: dayHeading(nowMs.value, day), rows }
  })
})

const nothingMatchesWords = computed(() => {
  const words = filterWords.value.trim()
  return words ? `Nothing matches "${words}".` : 'Nothing matches the filters.'
})

const oldestDayWords = computed(() => {
  const row = allRows.value.at(-1)
  const { title, sub } = row ? dayHeading(nowMs.value, row.day) : { title: '', sub: '' }
  return sub ? `${title.toLowerCase()}, ${sub}` : title
})

function selectedRowName(): string | undefined {
  return selectedRow.value?.name
}

function goToSelectedWork(): boolean {
  const work = selectedRow.value?.workName
  if (!work) {
    return false
  }
  goToWorkOrTask(work)
  return true
}

useListKeys({ moveBy, moveByGroup, copyName, selectedRowName }, { open: goToSelectedWork })

watch([namedRow, selectedName, selectedRow], pinSelection, { immediate: true })
</script>

<template>
  <div v-if="shownRows.length === 0 && allRows.length > 0" class="row empty">
    <span class="meta">{{ nothingMatchesWords }}</span>
  </div>
  <div v-else-if="allRows.length === 0" class="row empty">
    <span class="meta">Nothing has happened that the server still holds.</span>
  </div>
  <template v-for="day in days" :key="day.day">
    <div class="gh">
      {{ day.heading.title }}<span v-if="day.heading.sub" class="when">{{ day.heading.sub }}</span>
    </div>
    <table class="g" role="presentation">
      <colgroup>
        <col class="k-label" />
        <col class="k-pill" />
        <col />
        <col class="k-work" />
        <col class="k-age" />
      </colgroup>
      <tbody>
        <ActivityLine v-for="row in day.rows" :key="row.name" :row="row" />
      </tbody>
    </table>
  </template>
  <p v-if="oldestDayWords" class="meta end">
    An agent's dispatch, join and reports are one line, from sent to reported; a question and its answer are one
    line. The pane lists every event behind a line. This is all the server holds: closed work is kept for about a
    week, the oldest line here is from {{ oldestDayWords }}. A longer log needs the server to keep closed work
    longer and to give events by date.
  </p>
</template>
