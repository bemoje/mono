import { describe } from 'vitest'
import { it } from 'vitest'

describe('answerWords', () => {
  it.todo("answerText > should join the chosen option's word and the owner's words with a comma")
  it.todo("answerText > should use the option's meaning when it has no word, and the words alone with no option")
  it.todo('answerableOfQuestion > should use the words of the options only when there is one per option')
  it.todo('refusalOf > should say who settled it and when, in local time, for a 409')
  it.todo("refusalOf > should give the server's own reason for a 400 and say it may be recorded for no answer")
})

describe('writeState', () => {
  it.todo('send > should send one request and nothing while another is under way')
  it.todo('send > should give up after 10 s and keep the refusal')
  it.todo('send > should send nothing while the server is not live')
  it.todo('refusals > should go with the thing when it is no longer open')
  it.todo('refusals > should stay with a form, named with a /, until the form closes')
  it.todo('send > should leave no receipt when sent with none')
})

describe('AnswerPane', () => {
  it.todo('AnswerPane > should choose with a number key and send only with Ctrl Enter, never on a repeat')
  it.todo('AnswerPane > should keep the choice and the words as a draft of the thing, through a reload')
  it.todo('AnswerPane > should clear the draft only when the answer was written')
  it.todo('AnswerPane > should lock the pane while sending and say Sending in the status bar')
  it.todo('AnswerPane > should show the refusal with the draft kept, copy it with y and dismiss it with Esc')
  it.todo('AnswerPane > should say Not live before the owner tries when the server is gone')
  it.todo('AnswerPane > should answer a law proposal yes or no and point to the Laws view for the law')
  it.todo('MatterActions > should put Shift D and Shift X in front of the owner and write only on Ctrl Enter')
  it.todo('MatterActions > should take the choice back on Esc, and ask first for h on a doubt')
  it.todo('MatterActions > should settle a breach as done with Ctrl Enter')
})
