import assert from 'node:assert/strict'
import { beforeEach, describe, it } from 'node:test'
import { DIRECTIONS, SETTING_NAMES } from '../../src/scripts/constants.js'
import { GameController } from '../../src/scripts/controllers/GameController.js'
import { Settings } from '../../src/scripts/game/Settings.js'
import { answerWith, createFake } from '../support/fakes.js'

const MOVE = {
  hasMoved: true,
  scoreGained: 4,
  slides: [],
  merges: [],
  spawnedTiles: [],
  hasJustWon: false,
  isOver: false,
}

let game
let parts
let controller

const createGame = () => {
  return createFake(['start', 'move', 'restore', 'toState'], {
    size: 4,
    winTile: 2048,
    tiles: ['tile'],
    score: 8,
    moves: 2,
    highestTile: 4,
    isOver: false,
    isInProgress: false,
  })
}

beforeEach(() => {
  game = createGame()
  game.start.mock.mockImplementation(() => ({ spawnedTiles: ['spawned'] }))
  game.move.mock.mockImplementation(() => MOVE)
  game.restore.mock.mockImplementation(() => false)
  game.toState.mock.mockImplementation(() => ({ saved: true }))

  parts = {
    gridView: createFake(['focus', 'render', 'animateMove']),
    scoreView: createFake(['renderScore', 'showScoreGain']),
    overlayView: createFake(['closeAll', 'openGameOver', 'openWin', 'closeWin']),
    confirmDialogView: createFake(['ask', 'restoreFocus']),
    settings: new Settings(),
    highScoreController: createFake(
      ['showSize', 'beginGame', 'resumeGame', 'update', 'reset'],
      { value: 0 },
    ),
    savedGameController: createFake(['read', 'save', 'clear']),
    statisticsController: createFake(['recordRestart', 'recordMove']),
  }

  controller = new GameController({ game, ...parts })
})

describe('GameController.start', () => {
  it('starts a new game when there is no saved one', () => {
    controller.start()

    assert.deepEqual(game.start.mock.calls[0].arguments, [4, 2048])
    assert.equal(parts.savedGameController.clear.mock.callCount(), 1)
    assert.equal(parts.highScoreController.beginGame.mock.callCount(), 1)
    assert.deepEqual(parts.gridView.render.mock.calls[0].arguments, [
      { size: 4, winTile: 2048, tiles: ['tile'], spawnedTiles: ['spawned'] },
    ])
    assert.equal(parts.statisticsController.recordRestart.mock.callCount(), 0)
  })

  it('restores a saved game and its settings', () => {
    game.restore.mock.mockImplementation(() => true)
    game.size = 5
    game.winTile = 8192

    controller.start()

    assert.equal(game.start.mock.callCount(), 0)
    assert.equal(parts.settings.get(SETTING_NAMES.BOARD_SIZE), 5)
    assert.equal(parts.settings.get(SETTING_NAMES.WIN_TILE), 8192)
    assert.deepEqual(parts.highScoreController.showSize.mock.calls[0].arguments, [5])
    assert.deepEqual(
      parts.highScoreController.resumeGame.mock.calls[0].arguments,
      [8],
    )
    assert.deepEqual(parts.scoreView.renderScore.mock.calls[0].arguments, [8])
    assert.deepEqual(
      parts.gridView.render.mock.calls[0].arguments[0].spawnedTiles,
      [],
    )
  })
})

describe('GameController.requestMove', () => {
  it('renders, records and saves a move', () => {
    controller.requestMove(DIRECTIONS.LEFT)

    assert.deepEqual(game.move.mock.calls[0].arguments, [DIRECTIONS.LEFT])
    assert.deepEqual(parts.scoreView.showScoreGain.mock.calls[0].arguments, [4])
    assert.deepEqual(parts.gridView.animateMove.mock.calls[0].arguments, [MOVE])
    assert.deepEqual(parts.highScoreController.update.mock.calls[0].arguments, [8])
    assert.deepEqual(parts.statisticsController.recordMove.mock.calls[0].arguments, [
      { score: 8, highestTile: 4, hasJustWon: false, isOver: false },
    ])
    assert.deepEqual(parts.savedGameController.save.mock.calls[0].arguments, [
      { saved: true },
    ])
    assert.equal(parts.overlayView.openWin.mock.callCount(), 0)
  })

  it('does nothing when the tiles did not move', () => {
    game.move.mock.mockImplementation(() => ({ ...MOVE, hasMoved: false }))

    controller.requestMove(DIRECTIONS.UP)

    assert.equal(parts.gridView.animateMove.mock.callCount(), 0)
  })

  it('does not move after the game is over', () => {
    game.isOver = true

    controller.requestMove(DIRECTIONS.UP)

    assert.equal(game.move.mock.callCount(), 0)
  })

  it('opens the win dialog and pauses until the player continues', () => {
    game.move.mock.mockImplementation(() => ({ ...MOVE, hasJustWon: true }))

    controller.requestMove(DIRECTIONS.UP)
    controller.requestMove(DIRECTIONS.UP)

    assert.equal(game.move.mock.callCount(), 1)
    assert.deepEqual(parts.overlayView.openWin.mock.calls[0].arguments, [
      { winTile: 2048, summary: { score: 8, moves: 2, highestTile: 4 } },
    ])

    controller.continueAfterWin()
    controller.requestMove(DIRECTIONS.UP)

    assert.equal(parts.overlayView.closeWin.mock.callCount(), 1)
    assert.equal(game.move.mock.callCount(), 2)
  })

  it('opens the game-over dialog and clears the save when the game ends', () => {
    game.move.mock.mockImplementation(() => {
      game.isOver = true

      return { ...MOVE, hasJustWon: true, isOver: true }
    })

    controller.requestMove(DIRECTIONS.UP)

    assert.deepEqual(parts.overlayView.openGameOver.mock.calls[0].arguments, [
      {
        hasJustWon: true,
        winTile: 2048,
        summary: { score: 8, moves: 2, highestTile: 4 },
      },
    ])
    assert.equal(parts.overlayView.openWin.mock.callCount(), 0)
    assert.equal(parts.savedGameController.clear.mock.callCount(), 1)
    assert.equal(parts.savedGameController.save.mock.callCount(), 0)
  })
})

describe('GameController new game', () => {
  it('restarts at once when no game is in progress', async () => {
    await controller.requestNewGame()

    assert.equal(parts.confirmDialogView.ask.mock.callCount(), 0)
    assert.equal(game.start.mock.callCount(), 1)
    assert.equal(parts.gridView.focus.mock.callCount(), 0)
  })

  it('asks first, then restarts, counts the abandoned game and focuses the board', async () => {
    game.isInProgress = true
    answerWith(parts.confirmDialogView, true)

    await controller.requestNewGame()

    assert.equal(parts.confirmDialogView.ask.mock.callCount(), 1)
    assert.equal(parts.statisticsController.recordRestart.mock.callCount(), 1)
    assert.equal(game.start.mock.callCount(), 1)
    assert.equal(parts.gridView.focus.mock.callCount(), 1)
  })

  it('keeps the game when the player cancels and focuses the board if focus was not restored', async () => {
    game.isInProgress = true
    answerWith(parts.confirmDialogView, false)
    parts.confirmDialogView.restoreFocus.mock.mockImplementation(() => false)

    await controller.requestNewGame()

    assert.equal(game.start.mock.callCount(), 0)
    assert.equal(parts.gridView.focus.mock.callCount(), 1)
  })

  it('leaves focus where the dialog restored it', async () => {
    game.isInProgress = true
    answerWith(parts.confirmDialogView, false)
    parts.confirmDialogView.restoreFocus.mock.mockImplementation(() => true)

    await controller.requestNewGame()

    assert.equal(parts.gridView.focus.mock.callCount(), 0)
  })

  it('tells whether a game is in progress', () => {
    assert.equal(controller.isInProgress, false)

    game.isInProgress = true

    assert.equal(controller.isInProgress, true)
  })
})

describe('GameController high score reset', () => {
  it('does not ask when the record is 0', async () => {
    await controller.requestResetHighScore()

    assert.equal(parts.confirmDialogView.ask.mock.callCount(), 0)
  })

  it('resets the record after a confirmation and focuses the board', async () => {
    parts.highScoreController.value = 100
    answerWith(parts.confirmDialogView, true)

    await controller.requestResetHighScore()

    assert.equal(parts.highScoreController.reset.mock.callCount(), 1)
    assert.equal(parts.gridView.focus.mock.callCount(), 1)
  })

  it('keeps the record when the player cancels', async () => {
    parts.highScoreController.value = 100
    answerWith(parts.confirmDialogView, false)
    parts.confirmDialogView.restoreFocus.mock.mockImplementation(() => true)

    await controller.requestResetHighScore()

    assert.equal(parts.highScoreController.reset.mock.callCount(), 0)
  })
})

describe('GameController focus', () => {
  it('returns focus to the board', () => {
    controller.returnFocusToBoard()

    assert.equal(parts.gridView.focus.mock.callCount(), 1)
  })

  it('closes the dialogs and resets the win pause on restart', () => {
    game.move.mock.mockImplementation(() => ({ ...MOVE, hasJustWon: true }))
    controller.requestMove(DIRECTIONS.UP)

    controller.restart()
    controller.requestMove(DIRECTIONS.UP)

    assert.equal(parts.overlayView.closeAll.mock.callCount(), 1)
    assert.equal(game.move.mock.callCount(), 2)
  })
})
