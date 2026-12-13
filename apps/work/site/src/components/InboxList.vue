<script setup lang="ts">
import type { InboxGroup } from '../utils/inboxRows'
import type { InboxRow } from '../utils/inboxRows'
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
import { progressWidth } from '../utils/pieceLook'
import { rowElementId } from '../utils/focusList'
import { shownRows } from '../stores/inboxState'
import { siteFacts } from '../stores/siteData'
import { useKeys } from '../composables/useKeys'
import { useScrollToRow } from '../composables/useScrollToRow'
import { filterWords } from '../stores/inboxState'

/** The groups of the Inbox, one table each; a row is an option of the shell's listbox. */
const GROUPS: readonly { id: InboxGroup; title: string; note?: string }[] = [
  { id: 'needs', title: 'Needs you', note: 'what holds work up first' },
  { id: 'work', title: 'At work' },
  { id: 'pieces', title: 'Pieces' },
  { id: 'next', title: 'Up next', note: 'your order, lines no plan holds' },
]

const sections = computed(() => {
  const isUnfiltered = !filterWords.value.trim()
  return GROUPS.flatMap((group) => {
    const rows = shownRows.value.filter((row) => {
      return row.group === group.id
    })
    const isListed =
      rows.length > 0 || (isUnfiltered && (activeChip.value ? activeChip.value === group.id : group.id !== 'next'))
    return isListed
      ? [
          {
            ...group,
            rows,
            count: rows.filter((row) => {
              return row.group !== 'needs' || row.needsYou
            }).length,
            hasNone: !rows.some((row) => {
              return row.group !== 'needs' || row.needsYou
            }),
          },
        ]
      : []
  })
})

const answered = computed(() => {
  return siteFacts.value ? lastAnswered(siteFacts.value) : undefined
})

const reported = computed(() => {
  return siteFacts.value ? lastReported(siteFacts.value) : undefined
})

function reportedWords(): string {
  const last = reported.value
  if (!last?.agent.reportedAt) {
    return 'No agent is at work.'
  }
  const place = last.piece ? ` of ${last.piece}` : ''
  return `No agent is at work. The ${last.agent.role}${place} reported ${ago(nowMs.value, last.agent.reportedAt)}.`
}

function pick(row: InboxRow): void {
  selectRowAndClearGone(row.name)
}

function open(): boolean {
  const thing = selectedRow.value?.thing
  if (thing?.kind !== 'piece') {
    return false
  }
  goTo(`w-${thing.piece.number}`)
  return true
}

useKeys('list', {
  next: () => {
    return moveBy(1)
  },
  previous: () => {
    return moveBy(-1)
  },
  nextGroup: () => {
    return moveByGroup(1)
  },
  previousGroup: () => {
    return moveByGroup(-1)
  },
  nextNeed: moveToNextNeed,
  copy: copyName,
  open,
})

useScrollToRow(() => {
  return selectedRow.value?.name
})
</script>

<template>
  <div v-if="sections.length === 0" class="row empty">
    <span class="meta">Nothing matches "{{ filterWords.trim() }}".</span>
  </div>
  <template v-for="section in sections" :key="section.id">
    <div class="gh">
      {{ section.title }}<span class="mono">{{ section.count }}</span
      ><span class="grow"></span><span v-if="section.note" class="note">{{ section.note }}</span>
    </div>
    <div v-if="section.id === 'needs' && section.hasNone" class="row empty tall">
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
        <template v-if="answered"
          >You answered the last one, Q{{ answered.q }}, {{ ago(nowMs, answered.at) }}. </template
        >A new one shows here at once, and the tab's title says "(1) Work".
      </span>
    </div>
    <div v-else-if="section.id === 'work' && section.hasNone" class="row empty">
      <span class="meta">{{ reportedWords() }}</span>
    </div>
    <table v-if="section.rows.length" class="g" role="presentation">
      <colgroup>
        <col class="k-label" />
        <col class="k-pill" />
        <col />
        <col class="k-piece" />
        <col class="k-age" />
      </colgroup>
      <tbody>
        <tr
          v-for="row in section.rows"
          :id="rowElementId(row.name)"
          :key="row.name"
          role="option"
          :aria-selected="row.name === selectedRow?.name"
          :class="{ sel: row.name === selectedRow?.name, dim: row.isDim }"
          @click="pick(row)">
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
        </tr>
      </tbody>
    </table>
  </template>
</template>
