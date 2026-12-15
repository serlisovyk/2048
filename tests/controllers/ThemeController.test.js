import assert from 'node:assert/strict'
import { beforeEach, describe, it } from 'node:test'
import { STORAGE_KEYS, THEMES } from '../../src/scripts/constants.js'
import { ThemeController } from '../../src/scripts/controllers/ThemeController.js'
import { SafeStorage } from '../../src/scripts/storage/SafeStorage.js'
import { createFake, createMediaQuery } from '../support/fakes.js'

let view

const createController = (systemQuery) => {
  return new ThemeController({ view, storage: new SafeStorage(), systemQuery })
}

const renderedThemes = () => {
  return view.render.mock.calls.map(({ arguments: [theme] }) => theme)
}

beforeEach(() => {
  localStorage.clear()

  view = createFake(['render', 'transitionTo'])
})

describe('ThemeController', () => {
  it('follows the system theme until a theme is chosen', () => {
    const systemQuery = createMediaQuery(true)
    const controller = createController(systemQuery)

    controller.start()
    systemQuery.matches = false
    systemQuery.dispatchEvent(new Event('change'))

    assert.deepEqual(renderedThemes(), [THEMES.LIGHT, THEMES.DARK])
  })

  it('uses the stored theme and ignores the system', () => {
    localStorage.setItem(STORAGE_KEYS.THEME, THEMES.LIGHT)

    const systemQuery = createMediaQuery(false)
    const controller = createController(systemQuery)

    controller.start()
    systemQuery.dispatchEvent(new Event('change'))

    assert.deepEqual(renderedThemes(), [THEMES.LIGHT])
  })

  it('ignores a stored value that is not a theme', () => {
    localStorage.setItem(STORAGE_KEYS.THEME, 'sepia')

    createController(createMediaQuery(false)).start()

    assert.deepEqual(renderedThemes(), [THEMES.DARK])
  })

  it('toggles the theme, stores the choice and stops following the system', () => {
    const systemQuery = createMediaQuery(false)
    const controller = createController(systemQuery)

    controller.start()
    controller.toggle()

    assert.equal(localStorage.getItem(STORAGE_KEYS.THEME), THEMES.LIGHT)

    controller.toggle()
    systemQuery.matches = true
    systemQuery.dispatchEvent(new Event('change'))

    assert.equal(localStorage.getItem(STORAGE_KEYS.THEME), THEMES.DARK)
    assert.deepEqual(
      view.transitionTo.mock.calls.map(({ arguments: [theme] }) => theme),
      [THEMES.LIGHT, THEMES.DARK],
    )
    assert.deepEqual(renderedThemes(), [THEMES.DARK])
  })
})
