import assert from 'node:assert/strict'
import { beforeEach, describe, it, mock } from 'node:test'
import { OverlayView } from '../../src/scripts/ui/OverlayView.js'
import { appendElement } from '../support/dom.js'

const SUMMARY = { score: 120, moves: 30, highestTile: 64 }

let elements
let view

const createDialog = () => {
  const dialog = appendElement('dialog')

  dialog.innerHTML = Object.keys(SUMMARY)
    .map((key) => `<dd data-summary="${key}"></dd>`)
    .join('')

  return dialog
}

const summaryOf = (dialog) => {
  return [...dialog.querySelectorAll('[data-summary]')].map(
    ({ textContent }) => textContent,
  )
}

const cancel = (dialog) => {
  const event = new Event('cancel', { cancelable: true })

  dialog.dispatchEvent(event)

  return event
}

beforeEach(() => {
  document.body.replaceChildren()

  const winDialog = createDialog()
  const gameOverDialog = createDialog()

  elements = {
    winDialog,
    gameOverDialog,
    continueButton: appendElement('button', winDialog),
    winRestartButton: appendElement('button', winDialog),
    gameOverRestartButton: appendElement('button', gameOverDialog),
    winMessage: appendElement('button', winDialog),
    gameOverWinNote: appendElement('button', gameOverDialog),
  }

  view = new OverlayView(elements)
})

describe('OverlayView', () => {
  it('opens the win dialog with the goal and the summary', () => {
    view.openWin({ winTile: 2048, summary: SUMMARY })

    assert.equal(elements.winDialog.open, true)
    assert.equal(elements.winMessage.textContent, "You've reached 2048!")
    assert.deepEqual(summaryOf(elements.winDialog), ['120', '30', '64'])
  })

  it('opens the game-over dialog with the win note only after a win', () => {
    view.openGameOver({ hasJustWon: true, winTile: 512, summary: SUMMARY })

    assert.equal(elements.gameOverDialog.open, true)
    assert.equal(elements.gameOverWinNote.hidden, false)
    assert.equal(elements.gameOverWinNote.textContent, "You've reached 512!")
    assert.deepEqual(summaryOf(elements.gameOverDialog), ['120', '30', '64'])

    view.closeAll()
    view.openGameOver({ hasJustWon: false, winTile: 512, summary: SUMMARY })

    assert.equal(elements.gameOverWinNote.hidden, true)
  })

  it('closes the win dialog or every dialog', () => {
    view.openWin({ winTile: 2048, summary: SUMMARY })
    view.closeWin()

    assert.equal(elements.winDialog.open, false)

    view.openGameOver({ hasJustWon: false, winTile: 2048, summary: SUMMARY })
    view.closeAll()

    assert.equal(elements.gameOverDialog.open, false)
  })

  it('continues on the button or on Escape in the win dialog', () => {
    const handler = mock.fn()

    view.onContinue(handler)
    elements.continueButton.click()
    const event = cancel(elements.winDialog)

    assert.equal(event.defaultPrevented, true)
    assert.equal(handler.mock.callCount(), 2)
  })

  it('does not let Escape close the game-over dialog', () => {
    assert.equal(cancel(elements.gameOverDialog).defaultPrevented, true)
  })

  it('reports restart from both dialogs and the close of either', () => {
    const onRestart = mock.fn()
    const onClose = mock.fn()

    view.onRestart(onRestart)
    view.onClose(onClose)
    elements.winRestartButton.click()
    elements.gameOverRestartButton.click()
    elements.winDialog.dispatchEvent(new Event('close'))
    elements.gameOverDialog.dispatchEvent(new Event('close'))

    assert.equal(onRestart.mock.callCount(), 2)
    assert.equal(onClose.mock.callCount(), 2)
  })
})
