import assert from 'node:assert/strict'
import { beforeEach, describe, it } from 'node:test'
import { STATISTICS_VERSION, STORAGE_KEYS } from '../../src/scripts/constants.js'
import { StatisticsController } from '../../src/scripts/controllers/StatisticsController.js'
import { Statistics } from '../../src/scripts/game/Statistics.js'
import { SafeStorage } from '../../src/scripts/storage/SafeStorage.js'
import { IDLE_MOVE, ZERO_STATISTICS } from '../support/fixtures.js'
import { readJson, writeJson } from '../support/storage.js'

const createController = () => {
  return new StatisticsController({
    statistics: new Statistics(),
    storage: new SafeStorage(),
  })
}

beforeEach(() => localStorage.clear())

describe('StatisticsController', () => {
  it('loads the saved numbers of the current version', () => {
    const values = { played: 3, wins: 1, bestScore: 500, bestTile: 64 }

    writeJson(STORAGE_KEYS.STATISTICS, { version: STATISTICS_VERSION, ...values })

    const controller = createController()

    controller.start()

    assert.deepEqual(controller.values, values)
  })

  it('ignores saved numbers of another version', () => {
    writeJson(STORAGE_KEYS.STATISTICS, {
      version: STATISTICS_VERSION + 1,
      played: 3,
    })

    const controller = createController()

    controller.start()

    assert.deepEqual(controller.values, ZERO_STATISTICS)
  })

  it('saves a move only when it changed the numbers', () => {
    const controller = createController()

    controller.recordMove(IDLE_MOVE)
    assert.equal(readJson(STORAGE_KEYS.STATISTICS), null)

    controller.recordMove({ ...IDLE_MOVE, score: 8, highestTile: 4 })
    assert.deepEqual(readJson(STORAGE_KEYS.STATISTICS), {
      version: STATISTICS_VERSION,
      ...ZERO_STATISTICS,
      bestScore: 8,
      bestTile: 4,
    })
  })

  it('saves a restart and a reset', () => {
    const controller = createController()

    controller.recordRestart()
    assert.equal(readJson(STORAGE_KEYS.STATISTICS).played, 1)

    controller.reset()
    assert.deepEqual(readJson(STORAGE_KEYS.STATISTICS), {
      version: STATISTICS_VERSION,
      ...ZERO_STATISTICS,
    })
  })
})
