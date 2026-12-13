<script setup lang="ts">
import type { ActivityRow } from '../utils/activityRows'
import { shortAge } from '../utils/times'
import { activeChip } from '../stores/activityState'
import { clockTime } from '../utils/times'
import { computed } from 'vue'
import { selectedRow } from '../stores/activityState'
import { nowMs } from '../stores/siteData'
import { rowElementId } from '../utils/focusList'
import { selectName } from '../stores/placeState'
import { rowAsNow } from '../utils/activityRows'
import { siteFacts } from '../stores/siteData'

/**
 * One line of the log. Its own component, so that moving the selection redraws the two lines that change and not the
 * whole log: a week is some hundreds of lines.
 */
const props = defineProps<{ row: ActivityRow }>()

const isSelected = computed(() => {
  return selectedRow.value?.name === props.row.name
})

const looks = computed(() => {
  return siteFacts.value
    ? rowAsNow(props.row, siteFacts.value, nowMs.value)
    : { tone: props.row.tone, text: props.row.text }
})

/** A decision shows who decided and why on a second line, when the log is narrowed to decisions. */
const isTwoLines = computed(() => {
  return activeChip.value === 'decision' && Boolean(props.row.note)
})
</script>

<template>
  <tr
    :id="rowElementId(row.name)"
    role="option"
    :aria-selected="isSelected"
    :class="{ sel: isSelected, dim: row.isDim }"
    @click="selectName(row.name)">
    <td class="id">{{ clockTime(row.at) }}</td>
    <td>
      <span :class="['pill', `p-${looks.tone}`]"
        ><span v-if="row.mark" :class="row.mark"></span>{{ row.pill }}</span
      >
    </td>
    <td class="title">
      <div class="cut">
        <span v-if="row.lead && row.isLeadMono" class="mono">{{ row.lead }}</span>
        <b v-else-if="row.lead">{{ row.lead }}</b>
        {{ looks.text }}
        <span v-if="row.note && !isTwoLines" class="meta">{{ row.note }}</span>
      </div>
      <div v-if="isTwoLines" class="cut meta">{{ row.note }}</div>
    </td>
    <td class="id">{{ row.pieceName }}</td>
    <td class="t">{{ shortAge(nowMs, row.at) }}</td>
  </tr>
</template>
