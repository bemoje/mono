<script setup lang="ts">
import KeyCap from './KeyCap.vue'
import MarkdownText from './MarkdownText.vue'
import ProposalYesNote from './ProposalYesNote.vue'
import type { SiteQuestion } from '../../../src/server/siteTypes'
import WriteBanner from './WriteBanner.vue'
import { answerDraftKey } from '../stores/draftState'
import { choiceDraftKey } from '../stores/draftState'
import { computed } from 'vue'
import { connectionLost } from '../stores/shellData'
import { dismissRefusal } from '../stores/writeState'
import { drafts } from '../stores/draftState'
import { isAnyWriteUnderWay } from '../stores/writeState'
import { isWriteFrozen } from '../stores/writeState'
import { isWriteUnderWay } from '../stores/writeState'
import { refusals } from '../stores/writeState'
import { sendWrite } from '../stores/writeState'
import { useCopy } from '../composables/useCopy'
import { useDraftText } from '../composables/useDraftText'
import { useKeys } from '../composables/useKeys'
import { useTemplateRef } from 'vue'
import { wordsOfHtml } from '../utils/paperHtml'

// A click chooses, and only the button Answer or Ctrl Enter sends. The choice
// and the words are a draft of the thing, kept until the answer is written. A
// refusal is shown here and keeps the draft. Its keys act while its card holds
// the focus.
const props = defineProps<{
  /** The number the server finds it by; its id when it has none. */
  name: string
  /** The recommended first; an action shows none of them. */
  options: SiteQuestion['options']
  /** Something only the owner can do: answering it with nothing says it is done. */
  isAction: boolean
  isProposal: boolean
}>()

const NUMBER_NAME = /^Q\d+$/

const { copied, failed: copyFailed, copy } = useCopy()
const root = useTemplateRef<HTMLElement>('root')
const wordsField = useTemplateRef<HTMLInputElement>('wordsField')

const ownWords = useDraftText(() => {
  return answerDraftKey(props.name)
})

const offered = computed(() => {
  return props.isAction ? [] : props.options
})

// Kept by its word: a question said anew may have its options in another order,
// and what was chosen is then still that one, or none
const chosenIndex = computed(() => {
  const kept = drafts[choiceDraftKey(props.name)]
  return offered.value.findIndex((option) => {
    return option.say === kept
  })
})

const chosen = computed(() => {
  return offered.value[chosenIndex.value]
})

const refusal = computed(() => {
  return refusals[props.name]
})

// Nothing changes while a write is under way, nor under a refusal that is not
// yet dismissed.
const isFrozen = computed(() => {
  return isWriteFrozen(props.name)
})

const isNumbered = computed(() => {
  return NUMBER_NAME.test(props.name)
})

// What an answer says: the chosen option's word, then the owner's own words; an
// action with neither is done.
const answerToSend = computed(() => {
  const word = chosen.value?.say ?? ''
  const typed = ownWords.value.trim()
  const said = word && typed ? `${word}, ${typed}` : word || typed
  return said || (props.isAction ? 'done' : '')
})

const canSend = computed(() => {
  return !isFrozen.value && !connectionLost.value && isNumbered.value && Boolean(answerToSend.value)
})

const sendWords = computed(() => {
  if (isWriteUnderWay(props.name)) {
    return 'Sending'
  }
  return props.isAction && !ownWords.value.trim() ? 'Done' : 'Answer'
})

// What will be sent, once something is chosen or typed
const sendPreview = computed(() => {
  if (!isNumbered.value) {
    return 'This one has no number: answer it in the chat.'
  }
  const isBegun = chosen.value !== undefined || ownWords.value.trim() !== ''
  return isBegun ? `Sends: "${props.name} ${answerToSend.value}"` : ''
})

function toggleOption(index: number): void {
  if (index === chosenIndex.value) {
    delete drafts[choiceDraftKey(props.name)]
  } else {
    chooseOption(index)
  }
}

function chooseOption(index: number): void {
  const option = offered.value[index]
  if (option) {
    drafts[choiceDraftKey(props.name)] = option.say
  }
}

function copyDraft(): void {
  void copy([chosen.value?.say, ownWords.value].filter(Boolean).join(', '))
}

async function sendAnswer(): Promise<void> {
  if (!canSend.value) {
    return
  }
  const { name } = props
  const body = { question: name, answer: answerToSend.value }
  if (await sendWrite({ name, label: name, kind: 'answer' }, { path: '/api/answer', body })) {
    ownWords.value = ''
    delete drafts[choiceDraftKey(name)]
  }
}

function hasKeys(): boolean {
  return Boolean(root.value?.closest('.qcard')?.contains(document.activeElement))
}

useKeys(
  'answering',
  {
    choose: (chord) => {
      const index = Number(chord) - 1
      if (index >= offered.value.length) {
        return false
      }
      if (!isFrozen.value) {
        chooseOption(index)
      }
      return true
    },
    words: () => {
      wordsField.value?.focus()
      return Boolean(wordsField.value)
    },
    answer: () => {
      if (!canSend.value) {
        return false
      }
      void sendAnswer()
      return true
    },
    unchoose: () => {
      if (refusal.value) {
        dismissRefusal(props.name)
        return true
      }
      if (isFrozen.value || chosenIndex.value < 0) {
        return false
      }
      toggleOption(chosenIndex.value)
      return true
    },
  },
  hasKeys
)
</script>

<template>
  <div ref="root" class="answer">
    <WriteBanner class="full" :refusal="refusal" kept="Your draft is kept." />
    <div class="answer-row">
      <button
        v-for="(option, index) in offered"
        :key="index"
        :class="['btn', 'choice', { sel: index === chosenIndex, pick: option.isPick }]"
        type="button"
        :title="wordsOfHtml(option.means.html)"
        :aria-pressed="index === chosenIndex"
        :disabled="isFrozen"
        @click="toggleOption(index)">
        <MarkdownText v-if="option.say === option.means.text" inline :text="option.means" />
        <template v-else>{{ option.say }}</template>
        <span v-if="option.isPick" class="recommended">recommended</span>
      </button>
      <input
        ref="wordsField"
        v-model="ownWords"
        class="in own"
        type="text"
        autocomplete="off"
        aria-label="Your own answer"
        placeholder="or type your own answer"
        :readonly="isAnyWriteUnderWay" />
      <button class="btn pri" type="button" :disabled="!canSend" @click="sendAnswer">{{ sendWords }}</button>
    </div>
    <p v-if="sendPreview" class="meta full">
      {{ sendPreview }}
      <MarkdownText v-if="chosen && chosen.say !== chosen.means.text" inline :text="chosen.means" />
    </p>
    <p v-if="isProposal" class="meta full"><ProposalYesNote :name="name" /></p>
    <div v-if="refusal" class="row full">
      <button class="btn" type="button" @click="copyDraft">
        {{ copied ? 'Copied' : copyFailed ? 'Not copied' : 'Copy the draft' }}
      </button>
      <button class="btn gh" type="button" @click="dismissRefusal(name)">
        Dismiss <KeyCap scope="answering" action="unchoose" />
      </button>
    </div>
  </div>
</template>
