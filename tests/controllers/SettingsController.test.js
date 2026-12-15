import assert from 'node:assert/strict'
import { beforeEach, describe, it } from 'node:test'
import {
  SETTING_NAMES,
  SETTINGS_VERSION,
  STORAGE_KEYS,
} from '../../src/scripts/constants.js'
import { SettingsController } from '../../src/scripts/controllers/SettingsController.js'
import { Settings } from '../../src/scripts/game/Settings.js'
import { SafeStorage } from '../../src/scripts/storage/SafeStorage.js'
import { answerWith, createFake } from '../support/fakes.js'
import { readJson, writeJson } from '../support/storage.js'

const { BOARD_SIZE, WIN_TILE } = SETTING_NAMES
const STATISTICS = { played: 1, wins: 0, bestScore: 4, bestTile: 2 }

let settings
let view
let gameController
let statisticsController
let confirmDialogView
let controller

beforeEach(() => {
  localStorage.clear()

  settings = new Settings()
  view = createFake([
    'open',
    'close',
    'render',
    'renderStatistics',
    'focusSetting',
    'focusResetStatistics',
  ])

  gameController = createFake(['restart'], { isInProgress: false })
  statisticsController = createFake(['reset'], { values: STATISTICS })
  confirmDialogView = createFake(['ask'])

  controller = new SettingsController({
    settings,
    view,
    gameController,
    statisticsController,
    confirmDialogView,
    storage: new SafeStorage(),
  })
})

describe('SettingsController.start', () => {
  it('restores saved settings of the current version', () => {
    writeJson(STORAGE_KEYS.SETTINGS, {
      version: SETTINGS_VERSION,
      [BOARD_SIZE]: 3,
      [WIN_TILE]: 1024,
    })

    controller.start()

    assert.deepEqual(settings.toState(), { [BOARD_SIZE]: 3, [WIN_TILE]: 1024 })
  })

  it('ignores saved settings of another version', () => {
    writeJson(STORAGE_KEYS.SETTINGS, {
      version: SETTINGS_VERSION + 1,
      [BOARD_SIZE]: 3,
    })

    controller.start()

    assert.equal(settings.get(BOARD_SIZE), 4)
  })
})

describe('SettingsController.open', () => {
  it('renders the settings, the win tile choices and the statistics, then opens', () => {
    controller.open()

    assert.deepEqual(view.render.mock.calls[0].arguments, [
      { [BOARD_SIZE]: 4, [WIN_TILE]: 2048 },
      { [WIN_TILE]: [1024, 2048, 4096] },
    ])
    assert.deepEqual(view.renderStatistics.mock.calls[0].arguments, [STATISTICS])
    assert.equal(view.open.mock.callCount(), 1)
  })
})

describe('SettingsController.requestChange', () => {
  it('re-renders and changes nothing for a value that is not new', async () => {
    await controller.requestChange(BOARD_SIZE, '4')

    assert.equal(view.render.mock.callCount(), 1)
    assert.equal(gameController.restart.mock.callCount(), 0)
    assert.equal(readJson(STORAGE_KEYS.SETTINGS), null)
  })

  it('applies, saves and restarts at once when no game is in progress', async () => {
    await controller.requestChange(BOARD_SIZE, '5')

    assert.deepEqual(readJson(STORAGE_KEYS.SETTINGS), {
      version: SETTINGS_VERSION,
      [BOARD_SIZE]: 5,
      [WIN_TILE]: 4096,
    })
    assert.equal(gameController.restart.mock.callCount(), 1)
    assert.equal(confirmDialogView.ask.mock.callCount(), 0)
    assert.equal(view.open.mock.callCount(), 0)
  })

  it('asks during a game, then applies, restarts and reopens on the setting', async () => {
    gameController.isInProgress = true
    answerWith(confirmDialogView, true)

    await controller.requestChange(WIN_TILE, '4096')

    assert.equal(view.close.mock.callCount(), 1)
    assert.equal(settings.get(WIN_TILE), 4096)
    assert.equal(gameController.restart.mock.callCount(), 1)
    assert.equal(view.open.mock.callCount(), 1)
    assert.deepEqual(view.focusSetting.mock.calls[0].arguments, [WIN_TILE])
  })

  it('keeps the setting when the player cancels and reopens on it', async () => {
    gameController.isInProgress = true
    answerWith(confirmDialogView, false)

    await controller.requestChange(WIN_TILE, '4096')

    assert.equal(settings.get(WIN_TILE), 2048)
    assert.equal(gameController.restart.mock.callCount(), 0)
    assert.deepEqual(view.focusSetting.mock.calls[0].arguments, [WIN_TILE])
  })
})

describe('SettingsController.requestResetStatistics', () => {
  it('resets the statistics after a confirmation and reopens', async () => {
    answerWith(confirmDialogView, true)

    await controller.requestResetStatistics()

    assert.equal(statisticsController.reset.mock.callCount(), 1)
    assert.equal(view.open.mock.callCount(), 1)
    assert.equal(view.focusResetStatistics.mock.callCount(), 0)
  })

  it('keeps the statistics when the player cancels and focuses the reset button', async () => {
    answerWith(confirmDialogView, false)

    await controller.requestResetStatistics()

    assert.equal(statisticsController.reset.mock.callCount(), 0)
    assert.equal(view.focusResetStatistics.mock.callCount(), 1)
  })
})
