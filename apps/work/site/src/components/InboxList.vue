<script setup lang="ts">
/** The groups of the Inbox, one table each; a row is an option of the shell's listbox. */
import type { InboxGroup } from '../utils/inboxRows'
import type { InboxRow } from '../utils/inboxRows'
import ListRow from './ListRow.vue'
import { shortAge } from '../utils/times'
import { ago } from '../utils/times'
import { activeChip } from '../stores/inboxState'
import { selectRowAndClearGone } from '../stores/inboxState'
import { computed } from 'vue'
import { copyName } from '../stores/inboxState'
import { selectedRow } from '../stores/inboxState'
import { goTo } from '../stores/placeState'
import { lastAnswered } from '../utils/recentNews'
import { lastReported } from '../utils/recentNews'
import { moveBy } from '../stores/inboxState'
import { moveByGroup } from '../stores/inboxState'
import { moveToNextNeed } from '../stores/inboxState'
import { nowMs } from '../stores/siteData'
import { pieceNameOf } from '../utils/pieceNames'
import { progressWidth } from '../utils/pieceLook'
import { shownRows } from '../stores/inboxState'
import { siteFacts } from '../stores/siteData'
import { useListKeys } from '../composables/useListKeys'
import { filterWords } from '../stores/inboxState'

const GROUPS: readonly { id: InboxGroup; title: string; note?: string }[] = [
  { id: 'needs', title: 'Needs you', note: 'what holds work up first' },
  { id: 'pieces', title: 'Pieces' },
  { id: 'work', title: 'At work' },
  { id: 'next', title: 'Up next', note: 'your order, lines no plan holds' },
]

/** A row the group's count counts: a thing put off waits on nobody. */
function isCounted(row: InboxRow): boolean {
  return row.group !== 'needs' || row.needsYou
}

/** A group with no row is listed while nothing is typed: the chip's own, else every group but Up next. */
function isGroupListed(group: InboxGroup, rows: readonly InboxRow[]): boolean {
  if (rows.length > 0) {
    return true
  }
  if (filterWords.value.trim()) {
    return false
  }
  return activeChip.value ? activeChip.value === group : group !== 'next'
}

const groups = computed(() => {
  return GROUPS.flatMap((group) => {
    const rows = shownRows.value.filter((row) => {
      return row.group === group.id
    })
    const countedRows = rows.filter(isCounted)
    return isGroupListed(group.id, rows) ? [{ ...group, rows, count: countedRows.length }] : []
  })
})

const lastAnsweredQuestion = computed(() => {
  return siteFacts.value ? lastAnswered(siteFacts.value) : undefined
})

const lastReportedAgent = computed(() => {
  return siteFacts.value ? lastReported(siteFacts.value) : undefined
})

const noAgentAtWorkWords = computed(() => {
  const last = lastReportedAgent.value
  if (!last?.agent.reportedAt) {
    return 'No agent is at work.'
  }
  const ofPiece = last.piece ? ` of ${last.piece}` : ''
  return `No agent is at work. The ${last.agent.role}${ofPiece} reported ${ago(nowMs.value, last.agent.reportedAt)}.`
})

function selectedRowName(): string | undefined {
  return selectedRow.value?.name
}

function goToSelectedPiece(): boolean {
  const thing = selectedRow.value?.thing
  if (thing?.kind !== 'piece') {
    return false
  }
  goTo(pieceNameOf(thing.piece))
  return true
}

useListKeys(
  { moveBy, moveByGroup, copyName, selectedRowName },
  { nextNeed: moveToNextNeed, open: goToSelectedPiece }
)
</script>

<template>
  <div v-if="groups.length === 0" class="row empty">
    <span class="meta">Nothing matches "{{ filterWords.trim() }}".</span>
  </div>
  <template v-for="group in groups" :key="group.id">
    <div class="gh">
      {{ group.title }}<span class="mono">{{ group.count }}</span
      ><span class="grow"></span><span v-if="group.note" class="note">{{ group.note }}</span>
    </div>
    <div v-if="group.id === 'needs' && group.count === 0" class="row empty tall">
      <span class="c-done">
        <svg
          viewBox="0 0 24 24"
          width="16"
          height="16"
          fill="none"
          stroke="currentColor"
          stroke-width="2.2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true">
          <path d="M20 6 9 17l-5-5"></path>
        </svg>
      </span>
      <span>Nothing waits on you.</span>
      <span class="meta">
        <template v-if="lastAnsweredQuestion"
          >You answered the last one, Q{{ lastAnsweredQuestion.q }},
          {{ ago(nowMs, lastAnsweredQuestion.at) }}. </template
        >A new one shows here at once, and the tab's title says "(1) Work".
      </span>
    </div>
    <div v-else-if="group.id === 'work' && group.count === 0" class="row empty">
      <span class="meta">{{ noAgentAtWorkWords }}</span>
    </div>
    <table v-if="group.rows.length" class="g" role="presentation">
      <colgroup>
        <col class="k-label" />
        <col class="k-pill" />
        <col />
        <col class="k-piece" />
        <col class="k-age" />
      </colgroup>
      <tbody>
        <ListRow
          v-for="row in group.rows"
          :key="row.name"
          :name="row.name"
          :is-dim="row.isDim"
          :selected-row-name="selectedRowName"
          @select="selectRowAndClearGone">
          <td class="id">{{ row.label }}</td>
          <td>
            <span :class="['pill', `p-${row.tone}`]"><span :class="row.mark"></span>{{ row.pill }}</span>
          </td>
          <td class="title">
            <div v-if="row.progress || row.thing.kind === 'piece'" class="row">
              <span class="cut">{{ row.title }}</span>
              <template v-if="row.progress">
                <span class="bar"><i :style="{ width: progressWidth(row.progress) }"></i></span>
                <span class="meta mono">{{ row.progress.done }}/{{ row.progress.all }}</span>
              </template>
              <span v-else class="meta">no plan yet</span>
            </div>
            <div v-else class="cut">
              {{ row.title }}
              <span v-if="row.changes" class="meta"
                >{{ row.changes.files }} files <span class="c-done">+{{ row.changes.plus }}</span
                >{{ ' ' }}<span class="c-err">&minus;{{ row.changes.minus }}</span></span
              >
            </div>
          </td>
          <td class="id">{{ row.pieceName }}</td>
          <td class="t">{{ shortAge(nowMs, row.at) }}</td>
        </ListRow>
      </tbody>
    </table>
  </template>
</template>
