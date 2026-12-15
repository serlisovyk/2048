import assert from 'node:assert/strict'
import { beforeEach, describe, it } from 'node:test'
import { SAVED_GAME_VERSION, STORAGE_KEYS } from '../../src/scripts/constants.js'
import { SavedGameController } from '../../src/scripts/controllers/SavedGameController.js'
import { SafeStorage } from '../../src/scripts/storage/SafeStorage.js'
import { writeJson } from '../support/storage.js'

beforeEach(() => localStorage.clear())

describe('SavedGameController', () => {
  it('saves the state with the current version and reads it back', () => {
    const controller = new SavedGameController({ storage: new SafeStorage() })

    controller.save({ score: 12 })

    assert.deepEqual(controller.read(), { version: SAVED_GAME_VERSION, score: 12 })
  })

  it('reads nothing when no game is saved', () => {
    const controller = new SavedGameController({ storage: new SafeStorage() })

    assert.equal(controller.read(), null)
  })

  it('drops a save of an unknown or newer version', () => {
    const controller = new SavedGameController({ storage: new SafeStorage() })

    writeJson(STORAGE_KEYS.SAVED_GAME, { version: 'old', score: 1 })
    assert.equal(controller.read(), null)

    writeJson(STORAGE_KEYS.SAVED_GAME, { version: SAVED_GAME_VERSION + 1, score: 1 })
    assert.equal(controller.read(), null)
  })

  it('drops an older save that has no upgrade', () => {
    const controller = new SavedGameController({ storage: new SafeStorage() })

    writeJson(STORAGE_KEYS.SAVED_GAME, { version: SAVED_GAME_VERSION - 1, score: 1 })

    assert.equal(controller.read(), null)
  })

  it('upgrades an older save step by step', () => {
    const controller = new SavedGameController({
      storage: new SafeStorage(),
      upgrades: {
        [SAVED_GAME_VERSION - 2]: (saved) => ({
          ...saved,
          version: SAVED_GAME_VERSION - 1,
          a: 1,
        }),
        [SAVED_GAME_VERSION - 1]: (saved) => ({
          ...saved,
          version: SAVED_GAME_VERSION,
          b: 2,
        }),
      },
    })

    writeJson(STORAGE_KEYS.SAVED_GAME, { version: SAVED_GAME_VERSION - 2 })

    assert.deepEqual(controller.read(), { version: SAVED_GAME_VERSION, a: 1, b: 2 })
  })

  it('clears the save', () => {
    const controller = new SavedGameController({ storage: new SafeStorage() })

    controller.save({ score: 12 })
    controller.clear()

    assert.equal(localStorage.getItem(STORAGE_KEYS.SAVED_GAME), null)
  })
})
