import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { SETTING_NAMES, WIN_TILES } from '../../src/scripts/constants.js'
import { Settings } from '../../src/scripts/game/Settings.js'

const { BOARD_SIZE, WIN_TILE } = SETTING_NAMES

describe('Settings', () => {
  it('starts with a 4×4 board and the middle win tile', () => {
    const settings = new Settings()

    assert.deepEqual(settings.toState(), { [BOARD_SIZE]: 4, [WIN_TILE]: 2048 })
  })

  it('lists the allowed values as a copy', () => {
    const settings = new Settings()
    const sizes = settings.getAllowedValues(BOARD_SIZE)

    sizes.push(9)

    assert.deepEqual(settings.getAllowedValues(BOARD_SIZE), [3, 4, 5])
    assert.deepEqual(settings.getAllowedValues(WIN_TILE), [...WIN_TILES[4]])
  })

  it('tells a new allowed value from the current, a disallowed or an unknown one', () => {
    const settings = new Settings()

    assert.equal(settings.isNewValue(BOARD_SIZE, 5), true)
    assert.equal(settings.isNewValue(BOARD_SIZE, '3'), true)
    assert.equal(settings.isNewValue(BOARD_SIZE, 4), false)
    assert.equal(settings.isNewValue(BOARD_SIZE, 7), false)
    assert.equal(settings.isNewValue('volume', 3), false)
  })

  it('sets a value given as text and resets the setting that depends on it', () => {
    const settings = new Settings()

    settings.set(WIN_TILE, 4096)
    settings.set(BOARD_SIZE, '3')

    assert.deepEqual(settings.toState(), { [BOARD_SIZE]: 3, [WIN_TILE]: 512 })
  })

  it('ignores a value that is not new', () => {
    const settings = new Settings()

    settings.set(WIN_TILE, 4096)
    settings.set(BOARD_SIZE, 4)

    assert.equal(settings.get(WIN_TILE), 4096)
  })

  it('restores a saved state and falls back to defaults for the rest', () => {
    const settings = new Settings()

    settings.restore({ [BOARD_SIZE]: 5, [WIN_TILE]: 8192 })

    assert.deepEqual(settings.toState(), { [BOARD_SIZE]: 5, [WIN_TILE]: 8192 })

    settings.restore({ [BOARD_SIZE]: 5, [WIN_TILE]: 2 })

    assert.deepEqual(settings.toState(), { [BOARD_SIZE]: 5, [WIN_TILE]: 4096 })

    settings.restore(null)

    assert.deepEqual(settings.toState(), { [BOARD_SIZE]: 4, [WIN_TILE]: 2048 })
  })

  it('returns a copy of the state', () => {
    const settings = new Settings()

    settings.toState()[BOARD_SIZE] = 3

    assert.equal(settings.get(BOARD_SIZE), 4)
  })
})
