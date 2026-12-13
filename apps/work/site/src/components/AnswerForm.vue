<script setup lang="ts">
import type { Answerable } from '../utils/answerable'
import KeyCap from './KeyCap.vue'
import ProposalYesNote from './ProposalYesNote.vue'
import ReceiptNote from './ReceiptNote.vue'
import WriteBanner from './WriteBanner.vue'
import { answerDraftKey } from '../stores/draftState'
import { answerText } from '../utils/answerable'
import { choiceDraftKey } from '../stores/draftState'
import { clockTime } from '../utils/times'
import { computed } from 'vue'
import { copyName } from '../stores/inboxState'
import { dismissRefusal } from '../stores/writeState'
import { drafts } from '../stores/draftState'
import { focusList } from '../utils/focusList'
import { connectionLost } from '../stores/siteData'
import { isAnyWriteUnderWay } from '../stores/writeState'
import { isWriteFrozen } from '../stores/writeState'
import { isWriteUnderWay } from '../stores/writeState'
import { keyLabelOf } from '../utils/keyLabels'
import { moveBy } from '../stores/inboxState'
import { moveToNextNeed } from '../stores/inboxState'
import { receipts } from '../stores/writeState'
import { refusals } from '../stores/writeState'
import { sendWrite } from '../stores/writeState'
import { useCopy } from '../composables/useCopy'
import { useDraftText } from '../composables/useDraftText'
import { useKeys } from '../composables/useKeys'
import { useTemplateRef } from 'vue'

/**
 * The answering part of a question or a law proposal: its options, the owner's own words, and what the keys of
 * `answering` do with them. Only Ctrl Enter sends. A choice and the words are a draft of the thing, kept until
 * the answer is written. A refusal is shown here and keeps the draft.
 */
const props = defineProps<{ thing: Answerable }>()

const WORDS_KEY = keyLabelOf('answering', 'words')
const FIRST_OPTION_KEY = keyLabelOf('answering', 'choose')

const { copied, failed: copyFailed, copy } = useCopy()
const wordsField = useTemplateRef<HTMLTextAreaElement>('wordsField')

const choiceKey = computed(() => {
  return choiceDraftKey(props.thing.name)
})

const ownWords = useDraftText(() => {
  return answerDraftKey(props.thing.name)
})

const chosenIndex = computed(() => {
  const kept = drafts[choiceKey.value]
  const index = kept === undefined ? -1 : Number(kept)
  return Number.isInteger(index) && index >= 0 && index < props.thing.options.length ? index : -1
})

const refusal = computed(() => {
  return refusals[props.thing.name]
})

const receipt = computed(() => {
  return receipts[props.thing.name]
})

/** Nothing changes while a write is under way, nor under a refusal that is not yet dismissed. */
const isFrozen = computed(() => {
  return isWriteFrozen(props.thing.name)
})

const isThisWriteUnderWay = computed(() => {
  return isWriteUnderWay(props.thing.name)
})

/** What an answer sends: the choice and the words; an action with neither is done. */
const answerToSend = computed(() => {
  const said = answerText(props.thing.options[chosenIndex.value], ownWords.value)
  return said || (props.thing.isAction ? 'done' : '')
})

const canSend = computed(() => {
  return !isFrozen.value && !connectionLost.value && Boolean(props.thing.number) && Boolean(answerToSend.value)
})

const sendPreview = computed(() => {
  if (!props.thing.number) {
    return 'This one has no number: answer it in the chat.'
  }
  const withOption = props.thing.options.length ? ` with ${FIRST_OPTION_KEY}` : ''
  return answerToSend.value
    ? `Sends: "${props.thing.number} ${answerToSend.value}"`
    : `Nothing to send yet: choose an option${withOption} or write with ${WORDS_KEY}.`
})

const wordsPlaceholder = computed(() => {
  return props.thing.options.length
    ? `Your own words, with or without an option (${WORDS_KEY})`
    : `Your own words (${WORDS_KEY})`
})

const isYesToProposal = computed(() => {
  return props.thing.isProposal && Boolean(receipt.value?.said.startsWith('yes'))
})

const copyDraftWords = computed(() => {
  if (copied.value) {
    return 'Copied'
  }
  return copyFailed.value ? 'Not copied' : 'Copy the draft'
})

function chooseOption(index: number): void {
  drafts[choiceKey.value] = String(index)
}

function clearChoice(): void {
  delete drafts[choiceKey.value]
}

function copyDraft(): void {
  void copy([props.thing.options[chosenIndex.value]?.say, ownWords.value].filter(Boolean).join(', '))
}

/** Leaves it open and moves on: to the next that needs the owner, else the next row. */
function leaveForNext(): boolean {
  return !isAnyWriteUnderWay.value && (moveToNextNeed() || moveBy(1))
}

async function sendAnswer(): Promise<void> {
  const { name, number } = props.thing
  const said = answerToSend.value
  const target = { name, label: number ?? name, kind: 'answer' } as const
  const written = await sendWrite(
    target,
    { path: '/api/answer', body: { question: number, answer: said } },
    (at) => {
      return { at, pill: `answered ${clockTime(at)}`, said }
    }
  )
  if (written) {
    ownWords.value = ''
    clearChoice()
    focusList()
  }
}

useKeys('answering', {
  choose: (chord) => {
    const index = Number(chord) - 1
    if (index >= props.thing.options.length) {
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
  later: leaveForNext,
  unchoose: () => {
    if (refusal.value) {
      dismissRefusal(props.thing.name)
      return true
    }
    if (isFrozen.value || chosenIndex.value < 0) {
      return false
    }
    clearChoice()
    return true
  },
})

/** `y` copies the draft under a refusal, else the row's name as the list does. */
useKeys('list', {
  copy: () => {
    if (!refusal.value) {
      return copyName()
    }
    copyDraft()
    return true
  },
})
</script>

<template>
  <template v-if="receipt">
    <ReceiptNote :receipt="receipt">
      <ProposalYesNote v-if="isYesToProposal" :name="thing.name" />
    </ReceiptNote>
    <div class="row">
      <button class="btn" type="button" @click="moveToNextNeed">
        Next that needs you <KeyCap scope="list" action="nextNeed" />
      </button>
    </div>
  </template>
  <template v-else>
    <WriteBanner :refusal="refusal" kept="Your draft is kept." />
    <div v-if="thing.how" class="code">{{ thing.how }}</div>
    <div class="col opts">
      <template v-for="(option, index) in thing.options" :key="index">
        <button
          v-if="!refusal || index === chosenIndex"
          :class="['opt', { sel: index === chosenIndex }]"
          type="button"
          :aria-pressed="index === chosenIndex"
          :disabled="isFrozen"
          @click="chooseOption(index)">
          <span class="kbd">{{ index + 1 }}</span>
          <span
            ><span v-if="option.say" class="say">{{ option.say }}</span
            >{{ option.means }}</span
          >
          <span v-if="option.isPick" class="pill p-idle">pick</span>
          <span v-else></span>
        </button>
      </template>
    </div>
    <textarea
      ref="wordsField"
      v-model="ownWords"
      class="in ta"
      aria-label="Your words"
      :placeholder="wordsPlaceholder"
      :readonly="isAnyWriteUnderWay"></textarea>
    <div v-if="refusal" class="row">
      <button class="btn" type="button" @click="copyDraft">
        {{ copyDraftWords }} <KeyCap scope="list" action="copy" />
      </button>
      <button class="btn gh" type="button" @click="dismissRefusal(thing.name)">
        Dismiss <KeyCap scope="answering" action="unchoose" />
      </button>
    </div>
    <template v-else>
      <div class="row answer-bar">
        <button class="btn pri" type="button" :disabled="!canSend" @click="sendAnswer">
          {{ isThisWriteUnderWay ? 'Sending' : 'Answer' }} <KeyCap scope="answering" action="answer" />
        </button>
        <button class="btn" type="button" :disabled="isAnyWriteUnderWay" @click="leaveForNext">
          Later <KeyCap scope="answering" action="later" />
        </button>
      </div>
      <p class="meta">{{ sendPreview }}</p>
      <p v-if="thing.isProposal" class="meta"><ProposalYesNote :name="thing.name" /></p>
    </template>
  </template>
</template>
