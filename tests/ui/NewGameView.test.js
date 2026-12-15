import assert from 'node:assert/strict'
import { describe, it, mock } from 'node:test'
import { NewGameView } from '../../src/scripts/ui/NewGameView.js'

describe('NewGameView', () => {
  it('reports a click on the New game button', () => {
    const button = document.createElement('button')
    const handler = mock.fn()

    new NewGameView({ button }).onNewGame(handler)
    button.click()

    assert.equal(handler.mock.callCount(), 1)
  })
})
