<script setup lang="ts">
import type { PieceRow } from '../utils/pieceRows'
import { ageShort } from '../utils/ages'
import { askToClose } from '../stores/piecePageState'
import { computed } from 'vue'
import { copyName } from '../stores/piecePageState'
import { current } from '../stores/piecePageState'
import { goToSection } from '../stores/piecePageState'
import { isMissing } from '../stores/piecePageState'
import { moveBy } from '../stores/piecePageState'
import { moveBySection } from '../stores/piecePageState'
import { now } from '../stores/workData'
import { piece } from '../stores/piecePageState'
import { place } from '../stores/placeState'
import { progressOf } from '../utils/inboxRows'
import { rowIdOf } from '../stores/placeState'
import { select } from '../stores/placeState'
import { showPaper } from '../stores/piecePageState'
import { site } from '../stores/workData'
import { story } from '../stores/piecePageState'
import { tasks } from '../stores/piecePageState'
import { timeText } from '../utils/ages'
import { useKeys } from '../composables/useKeys'
import { useScrollToRow } from '../composables/useScrollToRow'

const NO_PLAN = 'No plan yet: its tasks come from the plan, a "### Task N:" line each.'

/** A piece's list: its tasks, then its story, rows of the shell's listbox. */
const sections = computed(() => {
  const progress = piece.value ? progressOf(piece.value) : undefined
  return [
    {
      id: 'tasks',
      title: 'Tasks',
      count: progress ? `${progress.done} of ${progress.all}` : '0',
      key: 't',
      rows: tasks.value,
      note: '',
      none: piece.value?.design ? `${NO_PLAN} Its design is under Design (d).` : NO_PLAN,
    },
    {
      id: 'story',
      title: 'Story',
      count: String(story.value.length),
      key: 's',
      rows: story.value,
      note: 'events, commits and agents, newest first',
      none: 'Nothing has happened on this piece yet.',
    },
  ]
})

function firstOf(row: PieceRow): string {
  if (row.section === 'tasks') {
    return row.label
  }
  return row.isNow ? 'now' : row.at ? timeText(now.value, row.at, 'short') : ''
}

function lastOf(row: PieceRow): string {
  if (row.section === 'tasks') {
    return row.at ? timeText(now.value, row.at, 'short') : ''
  }
  return row.since ? ageShort(now.value, row.since) : ''
}

useKeys('list', {
  next: () => {
    return moveBy(1)
  },
  previous: () => {
    return moveBy(-1)
  },
  nextGroup: () => {
    return moveBySection(1)
  },
  previousGroup: () => {
    return moveBySection(-1)
  },
  copy: copyName,
})

useKeys('piece', {
  tasks: () => {
    return goToSection('tasks')
  },
  story: () => {
    return goToSection('story')
  },
  design: () => {
    return showPaper(piece.value?.design)
  },
  plan: () => {
    return showPaper(piece.value?.plan)
  },
  closePiece: askToClose,
})

useScrollToRow(() => {
  return current.value?.name
})
</script>

<template>
  <div v-if="!site" class="row empty"><span class="meta">Loading.</span></div>
  <div v-else-if="isMissing" class="col missing">
    <p class="h2">{{ place }} is not here.</p>
    <p class="ink2">
      The data holds no piece by that number: it was closed more than a week ago, or it was never opened.
    </p>
    <div>
      <a class="btn" href="#/inbox">Back to the Inbox <span class="kbd">g</span> <span class="kbd">i</span></a>
    </div>
  </div>
  <template v-else-if="piece">
    <template v-for="section in sections" :key="section.id">
      <div class="gh">
        {{ section.title }}<span class="mono">{{ section.count }}</span
        ><span class="grow"></span><span v-if="section.note" class="note">{{ section.note }}</span
        ><span class="kbd">{{ section.key }}</span>
      </div>
      <div v-if="section.rows.length === 0" class="row empty">
        <span class="meta">{{ section.none }}</span>
      </div>
      <table v-else class="g tight" role="presentation">
        <colgroup>
          <col class="k-first" />
          <col class="k-pill" />
          <col />
          <col class="k-meta" />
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
            @click="select(row.name)">
            <td class="id">{{ firstOf(row) }}</td>
            <td>
              <span :class="['pill', `p-${row.tone}`]"
                ><span :class="row.mark"></span><span class="cut">{{ row.pill }}</span></span
              >
            </td>
            <td class="title">
              <div class="cut">
                <b v-if="row.bold">{{ row.bold }}</b>{{ ' '
                }}<span v-if="row.mono" class="mono">{{ row.mono }}</span
                >{{ ' ' }}{{ row.title }}
                <span v-if="row.note" class="meta">{{ row.note }}</span>
              </div>
            </td>
            <td class="id">{{ row.meta }}</td>
            <td class="t">{{ lastOf(row) }}</td>
          </tr>
        </tbody>
      </table>
    </template>
  </template>
</template>
