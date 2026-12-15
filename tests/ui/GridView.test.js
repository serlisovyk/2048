import assert from 'node:assert/strict'
import { afterEach, beforeEach, describe, it, mock } from 'node:test'
import {
  TILE_CLEANUP_MS,
  TILE_POP_MS,
  TILE_SLIDE_MS,
} from '../../src/scripts/constants.js'
import { GridView } from '../../src/scripts/ui/GridView.js'
import { appendElement } from '../support/dom.js'

let element
let view

const tileElements = () => [...element.querySelectorAll('.tile')]
const tileText = () => tileElements().map((tile) => tile.textContent)

const renderTwoTiles = () => {
  view.render({
    size: 3,
    winTile: 512,
    tiles: [
      { id: 2, value: 4, row: 1, col: 2 },
      { id: 3, value: 16, row: 1, col: 0 },
      { id: 1, value: 2, row: 0, col: 0 },
    ],
    spawnedTiles: [{ id: 2 }],
  })
}

beforeEach(() => {
  mock.timers.enable({ apis: ['setTimeout'] })
  document.body.replaceChildren()

  element = appendElement('div')
  view = new GridView({ element })
})

afterEach(() => {
  mock.timers.reset()
  mock.restoreAll()
})

describe('GridView', () => {
  it('passes the animation durations to CSS and can take focus', () => {
    assert.equal(
      element.style.getPropertyValue('--tile-slide-duration'),
      `${TILE_SLIDE_MS}ms`,
    )
    assert.equal(
      element.style.getPropertyValue('--tile-pop-duration'),
      `${TILE_POP_MS}ms`,
    )
    assert.equal(element.tabIndex, -1)

    view.focus()

    assert.equal(document.activeElement, element)
  })

  it('renders the cells, the tiles and the board name', () => {
    renderTwoTiles()

    assert.equal(element.querySelectorAll('.grid-cell').length, 9)
    assert.equal(element.style.getPropertyValue('--board-size'), '3')
    assert.equal(element.getAttribute('aria-label'), '2048 board, 3×3, goal 512')

    const [four, , two] = tileElements()

    assert.equal(four.dataset.value, '4')
    assert.equal(four.classList.contains('new-tile'), true)
    assert.equal(four.style.getPropertyValue('--row'), '1')
    assert.equal(four.style.getPropertyValue('--col'), '2')
    assert.equal(two.classList.contains('new-tile'), false)
  })

  it('puts the tiles in reading order and drops animation classes once settled', () => {
    renderTwoTiles()

    mock.timers.tick(TILE_CLEANUP_MS)

    assert.deepEqual(tileText(), ['2', '16', '4'])
    assert.equal(element.querySelector('.new-tile'), null)
  })

  it('replaces the tiles on a new render', () => {
    renderTwoTiles()

    view.render({
      size: 4,
      winTile: 2048,
      tiles: [{ id: 7, value: 8, row: 3, col: 3 }],
      spawnedTiles: [],
    })

    assert.deepEqual(tileText(), ['8'])
    assert.equal(element.querySelectorAll('.grid-cell').length, 16)
  })

  it('animates a slide and spawns a tile after it', () => {
    renderTwoTiles()

    view.animateMove({
      slides: [{ id: 1, to: { row: 0, col: 2 } }],
      merges: [],
      spawnedTiles: [{ id: 9, value: 2, row: 2, col: 0 }],
    })

    const moved = tileElements().find((tile) => tile.textContent === '2')
    const spawned = tileElements().at(-1)

    assert.equal(element.classList.contains('is-sliding'), true)
    assert.equal(moved.style.getPropertyValue('--col'), '2')
    assert.deepEqual([...spawned.classList], ['tile', 'new-tile', 'after-slide'])

    mock.timers.tick(TILE_CLEANUP_MS)

    assert.equal(element.classList.contains('is-sliding'), false)
    assert.deepEqual(tileText(), ['2', '16', '4', '2'])
  })

  it('animates a merge and removes the merged tiles once settled', () => {
    renderTwoTiles()

    view.animateMove({
      slides: [{ id: 1, to: { row: 1, col: 2 } }],
      merges: [{ id: 5, value: 8, row: 1, col: 2, mergedFrom: [1, 2] }],
      spawnedTiles: [{ id: 6, value: 2, row: 0, col: 0 }],
    })

    assert.equal(element.querySelectorAll('.retired-tile').length, 2)
    assert.equal(element.querySelector('.merged-tile').textContent, '8')
    assert.equal(element.querySelector('.after-merge').textContent, '2')

    mock.timers.tick(TILE_CLEANUP_MS)

    assert.deepEqual(tileText(), ['2', '16', '8'])
  })

  it('finishes running animations before the next move', () => {
    const finish = mock.fn()

    mock.method(element, 'getAnimations', () => [{ finish }])
    renderTwoTiles()

    view.animateMove({ slides: [], merges: [], spawnedTiles: [] })

    assert.ok(finish.mock.callCount() >= 2)
  })
})
