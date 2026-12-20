<script setup lang="ts">
import { countOf } from '../utils/countOf'
import { DIGITS } from '../utils/keyTable'
import KeyCap from './KeyCap.vue'
import type { SiteWorkOrTask } from '../../../src/server/siteFacts'
import WriteBanner from './WriteBanner.vue'
import { computed } from 'vue'
import { connectionLost } from '../stores/siteData'
import { dismissOrClose } from '../stores/writeState'
import { dismissRefusal } from '../stores/writeState'
import { isAnyWriteUnderWay } from '../stores/writeState'
import { isWriteUnderWay } from '../stores/writeState'
import { keyLabelOf } from '../utils/keyLabels'
import { onBeforeUnmount } from 'vue'
import { onMounted } from 'vue'
import { openFormName } from '../stores/placeState'
import { workOrTaskNameOf } from '../utils/workNames'
import { ref } from 'vue'
import { refusals } from '../stores/writeState'
import { sendWrite } from '../stores/writeState'
import { useKeys } from '../composables/useKeys'
import { useTemplateRef } from 'vue'
import { watch } from 'vue'

/**
 * Closing a work or a task, in the pane: the owner chooses how it ends (`1` done, `2` given up) and `Ctrl Enter`
 * sends. Nothing is sent by the choice. The write is the console's one way of writing (`writeState`): the form is
 * locked while it is under way, and a refusal stays in it, with who and when when it was closed before, until Esc
 * dismisses it. A task is refused as done while an agent of it runs or its newest commit has no gate pass: given up
 * closes it all the same.
 */
const props = defineProps<{ item: SiteWorkOrTask }>()

type Outcome = 'done' | 'given-up'
const OUTCOMES: readonly {
  readonly id: Outcome
  readonly key: string
  readonly title: string
  readonly says: string
}[] = [
  { id: 'done', key: DIGITS[0], title: 'Done', says: 'It is finished.' },
  { id: 'given-up', key: DIGITS[1], title: 'Given up', says: 'It stops here, and nothing more is done on it.' },
]

const SEND_KEY = keyLabelOf('form', 'send')

const outcome = ref<Outcome>()
const optionsGroup = useTemplateRef<HTMLElement>('optionsGroup')
let focusedBefore: Element | null = null

const itemName = computed(() => {
  return workOrTaskNameOf(props.item)
})

/** What the write, and its refusal, are named by. */
const writeName = computed(() => {
  return `close/${itemName.value}`
})

const refusal = computed(() => {
  return refusals[writeName.value]
})

const isThisWriteUnderWay = computed(() => {
  return isWriteUnderWay(writeName.value)
})

const canSend = computed(() => {
  return Boolean(outcome.value) && !isAnyWriteUnderWay.value && !connectionLost.value
})

const subtasks = computed(() => {
  return props.item.kind === 'work' ? props.item.subtasks : []
})

const notDoneCount = computed(() => {
  return subtasks.value.filter((subtask) => {
    return subtask.state !== 'done'
  }).length
})

/** Why a task may not close as done yet; none for a work, which the owner may close at any stage. */
const closeRefusal = computed(() => {
  return props.item.kind === 'task' ? props.item.closeRefusal : undefined
})

function chooseOutcome(chord: string): boolean {
  const chosen = OUTCOMES.find((one) => {
    return one.key === chord
  })
  if (!chosen || isThisWriteUnderWay.value) {
    return false
  }
  outcome.value = chosen.id
  return true
}

async function sendClose(): Promise<boolean> {
  if (!outcome.value || !canSend.value) {
    return false
  }
  const target = { name: writeName.value, label: itemName.value, kind: 'close' } as const
  const { item } = props
  const [path, body] =
    item.kind === 'task'
      ? (['/api/task/close', { task: item.handle, outcome: outcome.value }] as const)
      : (['/api/work/close', { work: item.handle, outcome: outcome.value }] as const)
  if (await sendWrite(target, { path, body })) {
    openFormName.value = ''
  }
  return true
}

function closeForm(): boolean {
  if (isThisWriteUnderWay.value) {
    return false
  }
  dismissRefusal(writeName.value)
  openFormName.value = ''
  return true
}

/** Esc, as in every form (`dismissOrClose`). */
function escapeForm(): boolean {
  dismissOrClose(refusal.value, {
    dismiss: () => {
      dismissRefusal(writeName.value)
    },
    close: closeForm,
  })
  return true
}

useKeys(
  'form',
  {
    pick: chooseOutcome,
    send: sendClose,
    close: escapeForm,
  },
  () => {
    return openFormName.value === 'close'
  }
)

/** The form takes the focus from where it was opened, and gives it back when it closes, if that is still there. */
onMounted(() => {
  focusedBefore = document.activeElement
  optionsGroup.value?.querySelector<HTMLElement>('[role="radio"]')?.focus()
})

/** The form is of this work or task: it ends when another is selected, and when the pane shows it no more. */
watch(itemName, closeForm)
onBeforeUnmount(() => {
  dismissRefusal(writeName.value)
  if (openFormName.value === 'close') {
    openFormName.value = ''
  }
  if (focusedBefore instanceof HTMLElement && focusedBefore.isConnected) {
    focusedBefore.focus({ preventScroll: true })
  }
})
</script>

<template>
  <div class="ph">
    <b>Close</b><span class="ref">{{ itemName }}</span
    ><KeyCap class="push" scope="form" action="close" />
  </div>
  <div class="pb">
    <WriteBanner :refusal="refusal" kept="Your choice is kept." @dismiss="dismissRefusal(writeName)" />
    <p class="q">How does {{ item.title }} end?</p>
    <div ref="optionsGroup" class="col opts" role="radiogroup" aria-label="How it ends">
      <button
        v-for="one in OUTCOMES"
        :key="one.id"
        :class="['opt', { sel: outcome === one.id }]"
        type="button"
        role="radio"
        :aria-checked="outcome === one.id"
        :disabled="isThisWriteUnderWay"
        @click="outcome = one.id">
        <span class="kbd">{{ one.key }}</span>
        <span
          ><b>{{ one.title }}</b> <span class="ink2">{{ one.says }}</span></span
        >
      </button>
    </div>
    <p v-if="outcome === 'done' && notDoneCount" class="meta">
      {{ notDoneCount }} of {{ countOf(subtasks.length, 'subtask') }}
      {{ subtasks.length === 1 ? 'is' : 'are' }} not done.
    </p>
    <p v-if="outcome === 'done' && closeRefusal" class="meta">
      It cannot close as done yet: {{ closeRefusal }}. Given up closes it all the same.
    </p>
    <p v-if="!outcome" class="meta">Choose one: nothing is sent until you press {{ SEND_KEY }}.</p>
  </div>
  <div class="pf">
    <button class="btn pri" type="button" :disabled="!canSend" @click="sendClose">
      {{ isThisWriteUnderWay ? 'Closing' : `Close ${itemName}` }} <KeyCap scope="form" action="send" />
    </button>
    <button class="btn gh" type="button" :disabled="isThisWriteUnderWay" @click="closeForm">
      Cancel <KeyCap scope="form" action="close" />
    </button>
  </div>
</template>
