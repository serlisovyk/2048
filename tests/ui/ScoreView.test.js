import assert from 'node:assert/strict'
import { afterEach, beforeEach, describe, it, mock } from 'node:test'
import { SCORE_ANNOUNCEMENT_DELAY_MS } from '../../src/scripts/constants.js'
import { ScoreView } from '../../src/scripts/ui/ScoreView.js'
import { appendElement } from '../support/dom.js'

let elements
let view

beforeEach(() => {
  mock.timers.enable({ apis: ['setTimeout'] })
  document.body.replaceChildren()

  elements = {
    scoreElement: appendElement('span'),
    highScoreElement: appendElement('span'),
    resetHighScoreButton: appendElement('button'),
    announcementElement: appendElement('div'),
    popsElement: appendElement('div'),
    recordBadgeElement: appendElement('span'),
  }
  elements.recordBadgeElement.textContent = 'New record!'

  view = new ScoreView(elements)
})

afterEach(() => mock.timers.reset())

describe('ScoreView score', () => {
  it('renders the score and announces the first one at once', () => {
    view.renderScore(16)

    assert.equal(elements.scoreElement.textContent, '16')
    assert.equal(elements.announcementElement.textContent, 'Score 16')
  })

  it('announces later scores after a pause, only the last one', () => {
    view.renderScore(0)
    view.renderScore(4)
    view.renderScore(12)

    assert.equal(elements.scoreElement.textContent, '12')
    assert.equal(elements.announcementElement.textContent, 'Score 0')

    mock.timers.tick(SCORE_ANNOUNCEMENT_DELAY_MS)

    assert.equal(elements.announcementElement.textContent, 'Score 12')
  })

  it('does not announce the same score twice', () => {
    view.renderScore(8)
    elements.announcementElement.textContent = ''

    view.renderScore(8)
    mock.timers.tick(SCORE_ANNOUNCEMENT_DELAY_MS)

    assert.equal(elements.announcementElement.textContent, '')
  })

  it('speaks the New record badge once with the score', () => {
    view.renderScore(0)
    view.showNewRecord()
    view.renderScore(20)
    mock.timers.tick(SCORE_ANNOUNCEMENT_DELAY_MS)

    assert.equal(elements.recordBadgeElement.hidden, false)
    assert.equal(elements.announcementElement.textContent, 'New record! Score 20')

    view.renderScore(24)
    mock.timers.tick(SCORE_ANNOUNCEMENT_DELAY_MS)

    assert.equal(elements.announcementElement.textContent, 'Score 24')
  })

  it('hides the badge when told or when its animation ends', () => {
    view.showNewRecord()
    view.hideNewRecord()

    assert.equal(elements.recordBadgeElement.hidden, true)

    view.showNewRecord()
    elements.recordBadgeElement.dispatchEvent(new Event('animationend'))

    assert.equal(elements.recordBadgeElement.hidden, true)
  })
})

describe('ScoreView score pop', () => {
  it('shows a gain as one pop that removes itself after its animation', () => {
    view.showScoreGain(4)
    view.showScoreGain(8)

    const pops = elements.popsElement.querySelectorAll('.score-pop')

    assert.equal(pops.length, 1)
    assert.equal(pops[0].textContent, '+8')

    pops[0].dispatchEvent(new Event('animationend'))

    assert.equal(elements.popsElement.children.length, 0)
  })

  it('shows nothing for no gain', () => {
    view.showScoreGain(0)

    assert.equal(elements.popsElement.children.length, 0)
  })
})

describe('ScoreView high score', () => {
  it('renders the high score and hides the reset button at 0', () => {
    view.renderHighScore(50)

    assert.equal(elements.highScoreElement.textContent, '50')
    assert.equal(elements.resetHighScoreButton.hidden, false)

    view.renderHighScore(0)

    assert.equal(elements.resetHighScoreButton.hidden, true)
  })

  it('reports a click on the reset button', () => {
    const handler = mock.fn()

    view.onResetHighScore(handler)
    elements.resetHighScoreButton.click()

    assert.equal(handler.mock.callCount(), 1)
  })
})
