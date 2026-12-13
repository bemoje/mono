<script setup lang="ts">
import EventFields from './EventFields.vue'
import type { PieceRow } from '../utils/pieceRows'
import { computed } from 'vue'
import { eventFieldsShown } from '../utils/activityRows'
import { fullTime } from '../utils/times'
import { goTo } from '../stores/placeState'
import { nowMs } from '../stores/siteData'
import { pieceInView } from '../stores/piecePageState'
import { selectName } from '../stores/placeState'
import { shortSha } from '../utils/pieceNames'
import { siteFacts } from '../stores/siteData'
import { timeText } from '../utils/times'
import { whoWords } from '../utils/settlements'

/**
 * What a row of a piece's page that is no agent and no paper says in the pane: a task (its steps, its commits, what
 * holds it up), a commit (its task, its files, where to read it), an event (its fields, by its own names, as Activity
 * says them), what is for Claude, and an agent's dispatch that nobody has joined yet.
 */
const props = defineProps<{ row: PieceRow }>()

const SHOWN_FILES = 12

const thing = computed(() => {
  return props.row.thing
})

const task = computed(() => {
  return thing.value.kind === 'task' ? thing.value.task : undefined
})

const commit = computed(() => {
  return thing.value.kind === 'commit' ? thing.value.commit : undefined
})

const event = computed(() => {
  return thing.value.kind === 'event' ? thing.value.event : undefined
})

const dispatch = computed(() => {
  const sent = thing.value.kind === 'run' ? thing.value.dispatch : undefined
  return sent?.type === 'agent-dispatched' ? sent : undefined
})

/** The commits that carry the task, as the piece holds them. */
const taskCommits = computed(() => {
  return (task.value?.commits ?? []).flatMap((sha) => {
    const found = pieceInView.value?.commits.find((one) => {
      return one.sha === sha
    })
    return found ? [found] : []
  })
})

/** The task a commit names: none named, none by its own word, or one of the plan. */
const commitTask = computed(() => {
  const named = commit.value?.task
  const title = pieceInView.value?.tasks.find((one) => {
    return one.n === named
  })?.title
  return { n: typeof named === 'number' ? named : undefined, title, none: named === 'none' }
})

const files = computed(() => {
  return commit.value?.files.slice(0, SHOWN_FILES) ?? []
})

const githubUrl = computed(() => {
  const repo = siteFacts.value?.repo
  return repo && commit.value ? `https://github.com/${repo}/commit/${commit.value.sha}` : undefined
})

/** The event's fields, less the one its row already says as its title. */
const fields = computed(() => {
  const all = event.value && siteFacts.value ? eventFieldsShown(event.value, siteFacts.value) : []
  return all.filter((field) => {
    return field.value !== props.row.title
  })
})

function goToQuestion(n: number): void {
  goTo('inbox', `Q${n}`)
}
</script>

<template>
  <div class="ph">
    <span v-if="task" class="ref">task {{ row.label }}</span>
    <span v-else-if="row.mono" class="ref">{{ row.mono }}</span>
    <span :class="['pill', `p-${row.tone}`]"><span :class="row.mark"></span>{{ row.pill }}</span>
    <span v-if="row.at" class="meta push">{{ timeText(nowMs, row.at) }}</span>
  </div>
  <div class="pb">
    <p class="q">{{ row.title }}</p>
    <template v-if="task">
      <div v-if="task.waitsOn.length" class="col field">
        <span class="lbl">Waits on</span>
        <p>
          <template v-for="(n, at) in task.waitsOn" :key="n">
            {{ at ? ', ' : '' }}<button class="link" type="button" @click="goToQuestion(n)">Q{{ n }}</button>
          </template>
        </p>
      </div>
      <div v-if="task.markedDone" class="col field">
        <span class="lbl">Marked done</span>
        <p class="ink2 text">
          {{ task.markedDone.why }} <span class="meta">{{ fullTime(task.markedDone.at) }}</span>
        </p>
      </div>
      <div v-if="taskCommits.length" class="col field">
        <span class="lbl">Commits</span>
        <p v-for="one in taskCommits" :key="one.sha">
          <button class="link mono" type="button" @click="selectName(one.sha)">{{ shortSha(one.sha) }}</button>
          {{ one.subject }} <span class="meta">{{ timeText(nowMs, one.at, 'short') }}</span>
        </p>
      </div>
      <div v-if="task.steps.length" class="col field">
        <span class="lbl">Steps</span>
        <ol class="list-values">
          <li v-for="(step, at) in task.steps" :key="at" class="ink2 text">{{ step }}</li>
        </ol>
      </div>
    </template>
    <template v-else-if="commit">
      <div class="col field">
        <span class="lbl">Task</span>
        <p v-if="commitTask.n !== undefined">
          <button class="link" type="button" @click="selectName(`task-${commitTask.n}`)">
            task {{ commitTask.n }}
          </button>
          {{ commitTask.title }}
          <span v-if="commit.placed" class="meta">placed by an event</span>
        </p>
        <p v-else class="ink2">
          {{ commit.merge ? 'A merge: no task.' : commitTask.none ? 'None: it says so.' : 'It names none.' }}
        </p>
      </div>
      <div v-if="files.length" class="col field">
        <span class="lbl">Files, {{ commit.files.length }}</span>
        <span v-for="file in files" :key="file" class="mono cut">{{ file }}</span>
        <span v-if="commit.files.length > files.length" class="meta"
          >and {{ commit.files.length - files.length }} more</span
        >
      </div>
      <p class="meta">
        <span class="mono">{{ commit.sha }}</span>
        <template v-if="githubUrl">
          ,
          <a class="link" :href="githubUrl" target="_blank" rel="noopener noreferrer">open on GitHub</a>
        </template>
      </p>
    </template>
    <template v-else-if="event">
      <p class="meta">by {{ whoWords(event.by) }}, {{ fullTime(event.at) }}</p>
      <EventFields :fields />
      <p class="meta mono">{{ event.id }}</p>
    </template>
    <template v-else-if="dispatch">
      <p class="meta">No agent has joined yet. It was sent as the {{ dispatch.role ?? 'agent' }}.</p>
      <p class="ink2 text">{{ dispatch.what }}</p>
    </template>
    <p v-else class="meta">What Claude does next about the piece; it is not yours to do.</p>
  </div>
</template>
