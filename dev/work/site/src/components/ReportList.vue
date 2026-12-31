<script setup lang="ts">
import ListRow from './ListRow.vue'
import { computed } from 'vue'
import { copyName } from '../stores/reportState'
import { followReports } from '../stores/reportState'
import { moveBy } from '../stores/reportState'
import { moveByGroup } from '../stores/reportState'
import { fullTime } from '../utils/times'
import { nowMs } from '../stores/shellData'
import { onMounted } from 'vue'
import { onUnmounted } from 'vue'
import { reportMarkOf } from '../utils/reportLook'
import { reports } from '../stores/reportData'
import { reportsFailure } from '../stores/reportData'
import { selectName } from '../stores/placeState'
import { selectedReport } from '../stores/reportState'
import { timeText } from '../utils/times'
import { shownRows } from '../stores/reportState'
import { useListKeys } from '../composables/useListKeys'

const GROUPS = [
  { kind: 'stored', title: 'Made by itself' },
  { kind: 'slow', title: 'By its button' },
  { kind: 'asked', title: 'Asked' },
] as const

const groups = computed(() => {
  return GROUPS.map((group) => {
    const rows = shownRows.value.flatMap((report) => {
      return report.kind === group.kind ? [{ report, mark: reportMarkOf(report) }] : []
    })
    return { ...group, rows }
  })
})

// A first visit: none of those made by itself is there yet
const isFirstMaking = computed(() => {
  const stored = groups.value[0]?.rows ?? []
  return (
    stored.every(({ report }) => {
      return report.isMissing
    }) &&
    stored.some(({ report }) => {
      return report.isBeingMade
    })
  )
})

function selectedRowName(): string | undefined {
  return selectedReport.value?.name
}

useListKeys({ moveBy, moveByGroup, copyName, selectedRowName })

let stopFollowing: (() => void) | undefined

onMounted(() => {
  stopFollowing = followReports()
})

onUnmounted(() => {
  stopFollowing?.()
})
</script>

<template>
  <div v-if="reportsFailure" class="row empty">
    <span class="meta c-err">The reports are not read: {{ reportsFailure }}.</span>
  </div>
  <div v-if="!reports" class="row empty">
    <span class="meta">Loading the reports.</span>
  </div>
  <div v-else-if="isFirstMaking" class="row empty">
    <span class="meta">The reports are being made: each shows as it lands.</span>
  </div>
  <template v-for="group in groups" :key="group.kind">
    <template v-if="group.rows.length">
      <div class="gh">
        {{ group.title }}<span class="mono">{{ group.rows.length }}</span>
      </div>
      <table class="g" role="presentation">
        <colgroup>
          <col />
          <col class="k-pill" />
          <col class="k-age" />
        </colgroup>
        <tbody>
          <ListRow
            v-for="{ report, mark } in group.rows"
            :key="report.name"
            :name="report.name"
            :is-dim="false"
            :selected-row-name="selectedRowName"
            @select="selectName">
            <td class="title">
              <div class="cut">{{ report.title }}</div>
            </td>
            <td>
              <span v-if="mark" :class="['pill', `p-${mark.tone}`]"
                ><span :class="mark.mark"></span>{{ mark.text }}</span
              >
            </td>
            <td class="t" :title="report.madeAt ? fullTime(report.madeAt) : undefined">
              {{ report.madeAt ? timeText(nowMs, report.madeAt) : '' }}
            </td>
          </ListRow>
        </tbody>
      </table>
    </template>
  </template>
</template>
