import assert from 'node:assert/strict'
import { before, describe, it } from 'node:test'
import { nextTask, pressKey, swipe } from './support/dom.js'
import { loadGamePage } from './support/page.js'
import { readJson } from './support/storage.js'

const $ = (selector) => document.querySelector(selector)
const $$ = (selector) => [...document.querySelectorAll(selector)]

const tiles = () => $$('.game-grid .tile:not(.retired-tile)')
const total = () => {
  return tiles().reduce((sum, tile) => sum + Number(tile.dataset.value), 0)
}

const pressEveryArrow = () => {
  for (const code of ['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown']) {
    pressKey(document, { code })
  }
}

before(async () => {
  localStorage.clear()
  localStorage.setItem('highScore4x4', '1000')

  loadGamePage()

  await import('../src/scripts/main.js')
})

describe('main.js wires the game together', () => {
  it('starts a 4×4 game with two tiles, a theme and the footer year', () => {
    assert.equal($$('.game-grid .grid-cell').length, 16)
    assert.equal(tiles().length, 2)
    assert.match(document.documentElement.dataset.theme, /^(light|dark)$/)
    assert.equal($('.footer-year').textContent, ` · ${new Date().getFullYear()}`)
  })

  it('moves the tiles from the keyboard and from a swipe', () => {
    const before = total()

    pressEveryArrow()
    swipe(document.body, -100, 0)

    assert.ok(total() > before)
    assert.ok(readJson('savedGame'))
  })

  it('switches the theme from its button', () => {
    const theme = document.documentElement.dataset.theme

    $('.theme-toggle').click()

    assert.notEqual(document.documentElement.dataset.theme, theme)
  })

  it('resets the high score after a confirmation', async () => {
    $('.reset-high-score-button').click()
    await nextTask()

    assert.equal($('.confirm-dialog').open, true)

    $('.confirm-accept-button').click()
    await nextTask()

    assert.equal(localStorage.getItem('highScore4x4'), '0')
  })

  it('handles the win and game-over dialog buttons', async () => {
    $('.continue-button').click()
    $('.win-overlay').dispatchEvent(new Event('close'))
    $('.win-restart-button').click()
    await nextTask()

    assert.equal(tiles().length, 2)
    assert.equal(localStorage.getItem('savedGame'), null)
  })

  it('opens the settings, changes the board size and asks before a reset', async () => {
    $('.settings-button').click()

    assert.equal($('.settings-dialog').open, true)

    const smallBoard = $('.settings-dialog input[name="boardSize"][value="3"]')

    smallBoard.checked = true
    smallBoard.dispatchEvent(new Event('change', { bubbles: true }))
    await nextTask()

    assert.equal($$('.game-grid .grid-cell').length, 9)

    $('.reset-statistics-button').click()
    await nextTask()

    assert.equal($('.confirm-dialog').open, true)

    $('.confirm-cancel-button').click()
    await nextTask()

    assert.equal($('.settings-dialog').open, true)
  })

  it('asks before a new game while one is in progress', async () => {
    pressEveryArrow()
    $('.new-game-button').click()
    await nextTask()

    assert.equal($('.confirm-dialog').open, true)

    $('.confirm-accept-button').click()
    await nextTask()

    assert.equal(tiles().length, 2)
  })
})
