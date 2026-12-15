import assert from 'node:assert/strict'
import { beforeEach, describe, it } from 'node:test'
import { HighScoreController } from '../../src/scripts/controllers/HighScoreController.js'
import { SafeStorage } from '../../src/scripts/storage/SafeStorage.js'
import { createFake } from '../support/fakes.js'

let scoreView
let controller

beforeEach(() => {
  localStorage.clear()

  scoreView = createFake(['renderHighScore', 'showNewRecord', 'hideNewRecord'])

  controller = new HighScoreController({ scoreView, storage: new SafeStorage() })
})

describe('HighScoreController', () => {
  it('shows the stored record of a board size', () => {
    localStorage.setItem('highScore5x5', '300')

    controller.showSize(5)

    assert.equal(controller.value, 300)
    assert.deepEqual(scoreView.renderHighScore.mock.calls[0].arguments, [300])
  })

  it('reads an invalid stored record as 0', () => {
    localStorage.setItem('highScore4x4', '-20')

    controller.showSize(4)

    assert.equal(controller.value, 0)
  })

  it('keeps a record it already knows when the stored one is lower', () => {
    controller.showSize(4)
    controller.update(100)
    localStorage.setItem('highScore4x4', '40')

    controller.showSize(4)

    assert.equal(controller.value, 100)
  })

  it('stores a higher score without a badge when there was no record to beat', () => {
    controller.showSize(4)
    controller.beginGame()
    controller.update(20)
    controller.update(10)

    assert.equal(controller.value, 20)
    assert.equal(localStorage.getItem('highScore4x4'), '20')
    assert.equal(scoreView.showNewRecord.mock.callCount(), 0)
    assert.equal(scoreView.hideNewRecord.mock.callCount(), 1)
  })

  it('shows the New record badge once when an old record is beaten', () => {
    localStorage.setItem('highScore4x4', '50')
    controller.showSize(4)
    controller.beginGame()

    controller.update(60)
    controller.update(70)

    assert.equal(scoreView.showNewRecord.mock.callCount(), 1)
    assert.equal(controller.value, 70)
  })

  it('has a record to beat after resuming a game below the record', () => {
    localStorage.setItem('highScore4x4', '50')
    controller.showSize(4)

    controller.resumeGame(50)
    controller.update(60)
    assert.equal(scoreView.showNewRecord.mock.callCount(), 0)

    controller.resumeGame(10)
    controller.update(70)
    assert.equal(scoreView.showNewRecord.mock.callCount(), 1)
  })

  it('resets the record of the shown size to 0', () => {
    controller.showSize(4)
    controller.update(80)

    controller.reset()

    assert.equal(controller.value, 0)
    assert.equal(localStorage.getItem('highScore4x4'), '0')
    assert.deepEqual(scoreView.renderHighScore.mock.calls.at(-1).arguments, [0])
    assert.equal(scoreView.hideNewRecord.mock.callCount(), 1)
  })
})
