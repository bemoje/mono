<script setup lang="ts">
import type { InboxGroup } from '../utils/inboxRows'
import type { InboxRow } from '../utils/inboxRows'
import { ageShort } from '../utils/ages'
import { ago } from '../utils/ages'
import { chip } from '../stores/inboxState'
import { choose } from '../stores/inboxState'
import { computed } from 'vue'
import { copyName } from '../stores/inboxState'
import { current } from '../stores/inboxState'
import { goTo } from '../stores/placeState'
import { lastAnswered } from '../utils/inboxRows'
import { lastReported } from '../utils/inboxRows'
import { moveBy } from '../stores/inboxState'
import { moveByGroup } from '../stores/inboxState'
import { moveToNeed } from '../stores/inboxState'
import { nextTick } from 'vue'
import { now } from '../stores/workData'
import { rowIdOf } from '../stores/placeState'
import { shown } from '../stores/inboxState'
import { site } from '../stores/workData'
import { useKeys } from '../composables/useKeys'
import { watch } from 'vue'
import { words } from '../stores/inboxState'

/** The groups of the Inbox, one table each; a row is an option of the shell's listbox. */
const GROUPS: readonly { id: InboxGroup; title: string; note?: string }[] = [
  { id: 'needs', title: 'Needs you', note: 'what holds work up first' },
  { id: 'work', title: 'At work' },
  { id: 'pieces', title: 'Pieces' },
  { id: 'next', title: 'Up next', note: 'your order, lines no plan holds' },
]

const sections = computed(() => {
  const isUnfiltered = !words.value.trim()
  return GROUPS.flatMap((group) => {
    const rows = shown.value.filter((row) => {
      return row.group === group.id
    })
    const isListed =
      rows.length > 0 || (isUnfiltered && (chip.value ? chip.value === group.id : group.id !== 'next'))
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
  return site.value ? lastAnswered(site.value) : undefined
})

const reported = computed(() => {
  return site.value ? lastReported(site.value) : undefined
})

function reportedWords(): string {
  const last = reported.value
  if (!last?.agent.reportedAt) {
    return 'No agent is at work.'
  }
  const place = last.piece ? ` of ${last.piece}` : ''
  return `No agent is at work. The ${last.agent.role}${place} reported ${ago(now.value, last.agent.reportedAt)}.`
}

function pick(row: InboxRow): void {
  choose(row.name)
}

function open(): boolean {
  const thing = current.value?.thing
  if (thing?.kind !== 'piece') {
    return false
  }
  goTo(`w-${thing.piece.number}`)
  return true
}

function widthOf(row: InboxRow): string {
  return row.progress ? `${Math.round((row.progress.done / row.progress.all) * 100)}%` : '0%'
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
  nextNeed: moveToNeed,
  copy: copyName,
  open,
})

watch(
  () => {
    return current.value?.name
  },
  async (name) => {
    await nextTick()
    document.getElementById(rowIdOf(name ?? ''))?.scrollIntoView({ block: 'nearest' })
  }
)
</script>

<template>
  <div v-if="sections.length === 0" class="row empty">
    <span class="meta">Nothing matches "{{ words.trim() }}".</span>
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
          >You answered the last one, Q{{ answered.q }}, {{ ago(now, answered.at) }}. </template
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
          :id="rowIdOf(row.name)"
          :key="row.name"
          role="option"
          :aria-selected="row.name === current?.name"
          :class="{ sel: row.name === current?.name, dim: row.isDim }"
          @click="pick(row)">
          <td class="id">{{ row.label }}</td>
          <td>
            <span :class="['pill', `p-${row.tone}`]"><span :class="row.mark"></span>{{ row.pill }}</span>
          </td>
          <td class="title">
            <div v-if="row.progress || row.thing.kind === 'piece'" class="row">
              <span class="cut">{{ row.title }}</span>
              <template v-if="row.progress">
                <span class="bar"><i :style="{ width: widthOf(row) }"></i></span>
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
          <td class="id">{{ row.piece }}</td>
          <td class="t">{{ ageShort(now, row.at) }}</td>
        </tr>
      </tbody>
    </table>
  </template>
</template>
