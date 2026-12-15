import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { Statistics } from '../../src/scripts/game/Statistics.js'
import { IDLE_MOVE, ZERO_STATISTICS } from '../support/fixtures.js'

describe('Statistics', () => {
  it('starts at zero', () => {
    assert.deepEqual(new Statistics().toState(), ZERO_STATISTICS)
  })

  it('restores valid numbers and drops invalid ones', () => {
    const statistics = new Statistics()

    statistics.restore({ played: 5, wins: 2, bestScore: 1200, bestTile: 256 })

    assert.deepEqual(statistics.toState(), {
      played: 5,
      wins: 2,
      bestScore: 1200,
      bestTile: 256,
    })

    statistics.restore({ played: -1, wins: 'x', bestScore: 1.5, bestTile: 300 })

    assert.deepEqual(statistics.toState(), ZERO_STATISTICS)
  })

  it('restores nothing from a missing state', () => {
    const statistics = new Statistics()

    statistics.restore({ played: 3, wins: 0, bestScore: 0, bestTile: 0 })
    statistics.restore(undefined)

    assert.deepEqual(statistics.toState(), ZERO_STATISTICS)
  })

  it('records a move and reports whether anything changed', () => {
    const statistics = new Statistics()

    assert.equal(statistics.recordMove(IDLE_MOVE), false)
    assert.equal(
      statistics.recordMove({ ...IDLE_MOVE, score: 20, highestTile: 8 }),
      true,
    )
    assert.equal(
      statistics.recordMove({ ...IDLE_MOVE, score: 10, highestTile: 16 }),
      true,
    )
    assert.equal(
      statistics.recordMove({ ...IDLE_MOVE, score: 10, highestTile: 4 }),
      false,
    )

    assert.deepEqual(statistics.toState(), {
      played: 0,
      wins: 0,
      bestScore: 20,
      bestTile: 16,
    })
  })

  it('counts a win and a finished game', () => {
    const statistics = new Statistics()

    assert.equal(statistics.recordMove({ ...IDLE_MOVE, hasJustWon: true }), true)
    assert.equal(statistics.recordMove({ ...IDLE_MOVE, isOver: true }), true)

    assert.deepEqual(statistics.toState(), {
      ...ZERO_STATISTICS,
      played: 1,
      wins: 1,
    })
  })

  it('counts a restart as a played game and resets to zero', () => {
    const statistics = new Statistics()

    statistics.recordRestart()

    assert.equal(statistics.toState().played, 1)

    statistics.reset()

    assert.deepEqual(statistics.toState(), ZERO_STATISTICS)
  })
})
