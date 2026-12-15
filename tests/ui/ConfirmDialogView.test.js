import assert from 'node:assert/strict'
import { afterEach, beforeEach, describe, it } from 'node:test'
import { ConfirmDialogView } from '../../src/scripts/ui/ConfirmDialogView.js'
import { appendElement, nextTask } from '../support/dom.js'

const PROMPT = {
  title: 'Start over?',
  message: 'Progress is lost.',
  confirmLabel: 'New game',
}

let elements
let opener
let view

beforeEach(() => {
  document.body.replaceChildren()

  const dialog = appendElement('dialog')

  elements = {
    dialog,
    titleElement: appendElement('h2', dialog),
    messageElement: appendElement('p', dialog),
    cancelButton: appendElement('button', dialog),
    confirmButton: appendElement('button', dialog),
  }
  opener = appendElement('button')

  view = new ConfirmDialogView(elements)
})

afterEach(() => {
  delete document.activeElement
})

describe('ConfirmDialogView.ask', () => {
  it('fills in the prompt and answers true on confirm', async () => {
    const answer = view.ask(PROMPT)

    assert.equal(elements.dialog.open, true)
    assert.equal(elements.titleElement.textContent, PROMPT.title)
    assert.equal(elements.messageElement.textContent, PROMPT.message)
    assert.equal(elements.confirmButton.textContent, PROMPT.confirmLabel)

    elements.confirmButton.click()

    assert.equal(await answer, true)
    assert.equal(elements.dialog.open, false)
    await nextTask()
  })

  it('answers false on cancel', async () => {
    const answer = view.ask(PROMPT)

    elements.cancelButton.click()

    assert.equal(await answer, false)
    await nextTask()
  })

  it('answers false when the dialog is closed another way', async () => {
    const answer = view.ask(PROMPT)

    elements.dialog.close()

    assert.equal(await answer, false)
  })

  it('ignores a close event while the dialog is still open', async () => {
    let answer = null

    view.ask(PROMPT).then((value) => {
      answer = value
    })
    elements.dialog.dispatchEvent(new Event('close'))
    await nextTask()

    assert.equal(answer, null)

    elements.confirmButton.click()
    await nextTask()

    assert.equal(answer, true)
  })

  it('answers false at once when it is already open', async () => {
    view.ask(PROMPT)

    assert.equal(await view.ask(PROMPT), false)
  })
})

describe('ConfirmDialogView.restoreFocus', () => {
  it('returns focus to the element that had it before the question', async () => {
    opener.focus()
    const answer = view.ask(PROMPT)

    assert.equal(view.restoreFocus(), false)

    elements.cancelButton.click()
    await answer

    assert.equal(view.restoreFocus(), true)
    assert.equal(document.activeElement, opener)
    assert.equal(view.restoreFocus(), false)
    await nextTask()
  })

  it('reports failure when the opener cannot take focus any more', async () => {
    opener.focus()
    const answer = view.ask(PROMPT)

    opener.remove()
    elements.cancelButton.click()
    await answer

    assert.equal(view.restoreFocus(), false)
    await nextTask()
  })

  it('has nothing to restore when the page itself had focus', async () => {
    document.body.focus()
    const answer = view.ask(PROMPT)

    elements.cancelButton.click()
    await answer

    assert.equal(view.restoreFocus(), false)
    await nextTask()
  })

  it('has nothing to restore when no element had focus', async () => {
    Object.defineProperty(document, 'activeElement', {
      configurable: true,
      value: null,
    })
    const answer = view.ask(PROMPT)

    delete document.activeElement
    elements.cancelButton.click()
    await answer

    assert.equal(view.restoreFocus(), false)
    await nextTask()
  })
})
