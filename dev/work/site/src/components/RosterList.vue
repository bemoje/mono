<script setup lang="ts">
import ListRow from './ListRow.vue'
import { ROSTER_GROUPS } from '../utils/rosterRows'
import { computed } from 'vue'
import { copyName } from '../stores/rosterState'
import { enterPane } from '../stores/workPaneState'
import { filterWords } from '../stores/rosterState'
import { isInPane } from '../stores/workPaneState'
import { kindInView } from '../stores/rosterState'
import { moveBy } from '../stores/rosterState'
import { moveByGroup } from '../stores/rosterState'
import { nowMs } from '../stores/siteData'
import { progressWidth } from '../utils/workLook'
import { selectName } from '../stores/placeState'
import { selectedRow } from '../stores/rosterState'
import { shortAge } from '../utils/times'
import { shownRows } from '../stores/rosterState'
import { useListKeys } from '../composables/useListKeys'

const groups = computed(() => {
  if (shownRows.value.length === 0 && filterWords.value.trim()) {
    return []
  }
  // One with no row is left out, but In progress: that nothing is going on is
  // said
  return ROSTER_GROUPS.map((group) => {
    return {
      ...group,
      rows: shownRows.value.filter((row) => {
        return row.group === group.id
      }),
    }
  }).filter((group) => {
    return group.rows.length > 0 || group.id === 'in-progress'
  })
})

function selectedRowName(): string | undefined {
  return selectedRow.value?.name
}

useListKeys({ moveBy, moveByGroup, copyName, selectedRowName }, { open: enterPane }, () => {
  return !isInPane.value
})
</script>

<template>
  <div v-if="groups.length === 0" class="row empty">
    <span class="meta">Nothing matches "{{ filterWords.trim() }}".</span>
  </div>
  <template v-for="group in groups" :key="group.id">
    <div class="gh">
      {{ group.title }}<span class="mono">{{ group.rows.length }}</span
      ><span class="grow"></span><span class="note">{{ group.note }}</span>
    </div>
    <div v-if="group.rows.length === 0" class="row empty">
      <span class="meta">No {{ kindInView }} is in progress.</span>
    </div>
    <table v-else class="g" role="presentation">
      <colgroup>
        <col class="k-label" />
        <col class="k-pill" />
        <col />
        <col class="k-work" />
        <col class="k-age" />
      </colgroup>
      <tbody>
        <ListRow
          v-for="row in group.rows"
          :key="row.name"
          :name="row.name"
          :is-dim="row.isDim"
          :selected-row-name="selectedRowName"
          @select="selectName">
          <td class="id">{{ row.label }}</td>
          <td>
            <span :class="['pill', `p-${row.tone}`]"><span :class="row.mark"></span>{{ row.pill }}</span>
          </td>
          <td class="title">
            <div class="row">
              <span class="cut">{{ row.title }}</span>
              <template v-if="row.progress">
                <span class="bar"><i :style="{ width: progressWidth(row.progress) }"></i></span>
                <span class="meta mono">{{ row.progress.done }}/{{ row.progress.all }}</span>
              </template>
              <span v-if="row.stage" class="meta">{{ row.stage }}</span>
            </div>
          </td>
          <td class="id">{{ row.commits }}</td>
          <td class="t">{{ shortAge(nowMs, row.at) }}</td>
        </ListRow>
      </tbody>
    </table>
  </template>
</template>
