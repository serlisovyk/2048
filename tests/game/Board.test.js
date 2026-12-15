import assert from 'node:assert/strict'
import { afterEach, describe, it, mock } from 'node:test'
import { DIRECTIONS } from '../../src/scripts/constants.js'
import { Board } from '../../src/scripts/game/Board.js'

const boardFrom = (cells) => {
  const board = new Board(cells.length)

  board.restore(cells)

  return board
}

afterEach(() => mock.restoreAll())

describe('Board.move', () => {
  it('slides tiles to the left without merging different values', () => {
    const board = boardFrom([
      [0, 2, 0, 4],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ])

    const result = board.move(DIRECTIONS.LEFT)

    assert.equal(result.hasMoved, true)
    assert.equal(result.scoreGained, 0)
    assert.deepEqual(board.toArray()[0], [2, 4, 0, 0])
  })

  it('merges a pair once and adds its value to the score', () => {
    const board = boardFrom([
      [2, 2, 2, 2],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ])

    const result = board.move(DIRECTIONS.LEFT)

    assert.deepEqual(board.toArray()[0], [4, 4, 0, 0])
    assert.equal(result.scoreGained, 8)
    assert.equal(result.merges.length, 2)
  })

  it('does not merge a merged tile again in the same move', () => {
    const board = boardFrom([
      [4, 2, 2, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ])

    board.move(DIRECTIONS.LEFT)

    assert.deepEqual(board.toArray()[0], [4, 4, 0, 0])
  })

  it('merges towards the move direction', () => {
    const board = boardFrom([
      [2, 2, 2, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ])

    board.move(DIRECTIONS.RIGHT)

    assert.deepEqual(board.toArray()[0], [0, 0, 2, 4])
  })

  it('moves columns up and down', () => {
    const board = boardFrom([
      [2, 0, 0],
      [0, 0, 0],
      [2, 0, 4],
    ])

    board.move(DIRECTIONS.UP)

    assert.deepEqual(board.toArray(), [
      [4, 0, 4],
      [0, 0, 0],
      [0, 0, 0],
    ])

    board.move(DIRECTIONS.DOWN)

    assert.deepEqual(board.toArray(), [
      [0, 0, 0],
      [0, 0, 0],
      [4, 0, 4],
    ])
  })

  it('reports slides and merges with tile ids and cells', () => {
    const board = boardFrom([
      [2, 2, 0],
      [0, 0, 0],
      [0, 0, 0],
    ])
    const [first, second] = board.toTiles()

    const { slides, merges } = board.move(DIRECTIONS.RIGHT)

    assert.deepEqual(slides, [
      { id: second.id, from: { row: 0, col: 1 }, to: { row: 0, col: 2 } },
      { id: first.id, from: { row: 0, col: 0 }, to: { row: 0, col: 2 } },
    ])
    assert.equal(merges.length, 1)
    assert.deepEqual(merges[0].mergedFrom, [second.id, first.id])
    assert.equal(merges[0].value, 4)
    assert.deepEqual({ row: merges[0].row, col: merges[0].col }, { row: 0, col: 2 })
  })

  it('reports no move when nothing can slide', () => {
    const board = boardFrom([
      [2, 4, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ])

    const result = board.move(DIRECTIONS.LEFT)

    assert.equal(result.hasMoved, false)
    assert.deepEqual(result.slides, [])
  })
})

describe('Board tiles', () => {
  it('starts empty', () => {
    const board = new Board(3)

    assert.deepEqual(board.toTiles(), [])
    assert.equal(board.getHighestTile(), 0)
  })

  it('lists tiles with unique ids in reading order', () => {
    const board = boardFrom([
      [0, 2, 0],
      [0, 0, 0],
      [8, 0, 0],
    ])

    const tiles = board.toTiles()

    assert.deepEqual(
      tiles.map(({ value, row, col }) => ({ value, row, col })),
      [
        { value: 2, row: 0, col: 1 },
        { value: 8, row: 2, col: 0 },
      ],
    )
    assert.notEqual(tiles[0].id, tiles[1].id)
    assert.equal(board.getHighestTile(), 8)
  })

  it('spawns a 2 or a 4 on an empty cell picked at random', () => {
    const board = boardFrom([
      [2, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
    ])
    const randomValues = [0, 0.5, 0.99, 0]

    mock.method(Math, 'random', () => randomValues.shift())

    const two = board.spawnRandomTile()
    const four = board.spawnRandomTile()

    assert.deepEqual(
      { row: two.row, col: two.col, value: two.value },
      {
        row: 0,
        col: 1,
        value: 2,
      },
    )
    assert.deepEqual(
      { row: four.row, col: four.col, value: four.value },
      {
        row: 2,
        col: 2,
        value: 4,
      },
    )
    assert.deepEqual(board.toArray(), [
      [2, 2, 0],
      [0, 0, 0],
      [0, 0, 4],
    ])
  })
})

describe('Board.hasAvailableMoves', () => {
  it('is false on a full board with no equal neighbours', () => {
    const board = boardFrom([
      [2, 4, 2],
      [4, 2, 4],
      [2, 4, 2],
    ])

    assert.equal(board.hasAvailableMoves(), false)
  })

  it('is true when two equal tiles touch in a row', () => {
    const board = boardFrom([
      [2, 4, 2],
      [4, 2, 4],
      [2, 4, 4],
    ])

    assert.equal(board.hasAvailableMoves(), true)
  })

  it('is true when two equal tiles touch in a column', () => {
    const board = boardFrom([
      [2, 4, 2],
      [4, 2, 4],
      [8, 16, 4],
    ])

    assert.equal(board.hasAvailableMoves(), true)
  })

  it('is true when a cell is empty', () => {
    const board = boardFrom([
      [2, 4, 2],
      [4, 0, 4],
      [2, 4, 2],
    ])

    assert.equal(board.hasAvailableMoves(), true)
  })
})

describe('Board.restore', () => {
  it('rejects something that is not a list of rows', () => {
    assert.equal(new Board(3).restore(null), false)
  })

  it('rejects a board of the wrong size', () => {
    assert.equal(new Board(4).restore([[2, 0, 0]]), false)
  })

  it('rejects a row that is not a list or has the wrong length', () => {
    const board = new Board(2)

    assert.equal(board.restore([[2, 0], 'ab']), false)
    assert.equal(board.restore([[2, 0], [2]]), false)
  })

  it('rejects a value that is not a power of two', () => {
    const board = new Board(3)

    assert.equal(
      board.restore([
        [3, 0, 0],
        [0, 0, 0],
        [0, 0, 0],
      ]),
      false,
    )
  })

  it('keeps the board as it was after a rejected restore', () => {
    const board = boardFrom([
      [2, 0],
      [0, 0],
    ])

    board.restore([
      [5, 0],
      [0, 0],
    ])

    assert.deepEqual(board.toArray(), [
      [2, 0],
      [0, 0],
    ])
  })
})
