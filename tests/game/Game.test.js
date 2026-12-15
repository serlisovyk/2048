import assert from 'node:assert/strict'
import { afterEach, beforeEach, describe, it, mock } from 'node:test'
import { DIRECTIONS } from '../../src/scripts/constants.js'
import { Game } from '../../src/scripts/game/Game.js'

const stateOf = (board, overrides = {}) => ({
  size: board.length,
  winTile: 256,
  board,
  score: 0,
  moves: 0,
  hasWon: false,
  ...overrides,
})

const gameFrom = (board, overrides) => {
  const game = new Game({ size: board.length, winTile: 256 })

  assert.equal(game.restore(stateOf(board, overrides)), true)

  return game
}

beforeEach(() => mock.method(Math, 'random', () => 0.5))

afterEach(() => mock.restoreAll())

describe('Game.start', () => {
  it('starts an empty game with two tiles', () => {
    const game = new Game({ size: 4, winTile: 2048 })

    const { spawnedTiles } = game.start(3, 512)

    assert.equal(spawnedTiles.length, 2)
    assert.equal(game.size, 3)
    assert.equal(game.winTile, 512)
    assert.equal(game.tiles.length, 2)
    assert.equal(game.score, 0)
    assert.equal(game.moves, 0)
    assert.equal(game.isOver, false)
    assert.equal(game.isInProgress, false)
  })
})

describe('Game.move', () => {
  it('scores a merge, counts the move and spawns a tile', () => {
    const game = gameFrom([
      [2, 2, 0],
      [0, 0, 0],
      [0, 0, 0],
    ])

    const result = game.move(DIRECTIONS.LEFT)

    assert.equal(result.hasMoved, true)
    assert.equal(result.spawnedTiles.length, 1)
    assert.equal(result.hasJustWon, false)
    assert.equal(result.isOver, false)
    assert.equal(game.score, 4)
    assert.equal(game.moves, 1)
    assert.equal(game.highestTile, 4)
    assert.equal(game.isInProgress, true)
  })

  it('changes nothing when the tiles cannot move', () => {
    const game = gameFrom([
      [2, 4, 0],
      [0, 0, 0],
      [0, 0, 0],
    ])

    const result = game.move(DIRECTIONS.LEFT)

    assert.deepEqual(result, {
      hasMoved: false,
      scoreGained: 0,
      slides: [],
      merges: [],
      spawnedTiles: [],
      hasJustWon: false,
      isOver: false,
    })
    assert.equal(game.moves, 0)
  })

  it('reports the win once', () => {
    const game = gameFrom([
      [128, 128, 0],
      [0, 0, 0],
      [0, 0, 0],
    ])

    assert.equal(game.move(DIRECTIONS.LEFT).hasJustWon, true)
    assert.equal(game.move(DIRECTIONS.RIGHT).hasJustWon, false)
  })

  it('ends the game when no move is left after the spawn', () => {
    const game = gameFrom([
      [4, 8, 4],
      [8, 4, 8],
      [2, 2, 16],
    ])

    const result = game.move(DIRECTIONS.LEFT)

    assert.equal(result.isOver, true)
    assert.equal(game.isOver, true)
    assert.equal(game.isInProgress, false)
    assert.equal(game.move(DIRECTIONS.UP).isOver, true)
  })
})

describe('Game state', () => {
  it('exports its state', () => {
    const board = [
      [2, 0, 0],
      [0, 4, 0],
      [0, 0, 0],
    ]
    const game = gameFrom(board, { score: 12, moves: 3, hasWon: true })

    assert.deepEqual(
      game.toState(),
      stateOf(board, { score: 12, moves: 3, hasWon: true }),
    )
    assert.equal(game.isInProgress, true)
  })

  it('rejects an invalid saved state and keeps the current game', () => {
    const board = [
      [2, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
    ]
    const game = new Game({ size: 4, winTile: 2048 })

    const invalidStates = [
      undefined,
      stateOf(board, { size: 6 }),
      stateOf(board, { winTile: 2048 }),
      stateOf(board, { score: -1 }),
      stateOf(board, { moves: 1.5 }),
      stateOf(board, { hasWon: 'no' }),
      stateOf([[2, 0, 0]]),
      { ...stateOf(board), board: [[2]] },
      stateOf([
        [0, 0, 0],
        [0, 0, 0],
        [0, 0, 0],
      ]),
      stateOf([
        [2, 4, 2],
        [4, 2, 4],
        [2, 4, 2],
      ]),
    ]

    for (const state of invalidStates) {
      assert.equal(game.restore(state), false, JSON.stringify(state))
    }

    assert.equal(game.size, 4)
    assert.equal(game.winTile, 2048)
  })
})
