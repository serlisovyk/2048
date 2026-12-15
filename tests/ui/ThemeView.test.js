import assert from 'node:assert/strict'
import { afterEach, beforeEach, describe, it, mock } from 'node:test'
import { THEMES } from '../../src/scripts/constants.js'
import { ThemeView } from '../../src/scripts/ui/ThemeView.js'
import { appendElement } from '../support/dom.js'
import { createMediaQuery } from '../support/fakes.js'

let root
let button
let metas
let reducedMotionQuery
let view

beforeEach(() => {
  document.body.replaceChildren()

  root = appendElement('div')
  button = appendElement('button', root)
  metas = [appendElement('meta', root), appendElement('meta', root)]
  reducedMotionQuery = createMediaQuery(false)

  view = new ThemeView({ root, button, themeColorMetas: metas, reducedMotionQuery })
})

afterEach(() => {
  delete document.startViewTransition
  mock.restoreAll()
})

const startViewTransition = () => {
  const transition = mock.fn((update) => {
    update()

    return { ready: Promise.reject(new Error('skipped')) }
  })

  document.startViewTransition = transition

  return transition
}

describe('ThemeView.render', () => {
  it('sets the theme and labels the button with the other theme', () => {
    view.render(THEMES.DARK)

    assert.equal(root.dataset.theme, THEMES.DARK)
    assert.equal(button.getAttribute('aria-label'), 'Switch to light theme')
    assert.equal(button.title, 'Switch to light theme')

    view.render(THEMES.LIGHT)

    assert.equal(button.getAttribute('aria-label'), 'Switch to dark theme')
  })

  it('copies the page colour into the theme-color metas', () => {
    root.style.setProperty('--page-bg', ' #faf8ef ')

    view.render(THEMES.LIGHT)

    assert.deepEqual(
      metas.map(({ content }) => content),
      ['#faf8ef', '#faf8ef'],
    )
  })

  it('leaves the metas alone when there is no page colour', () => {
    metas.forEach((meta) => {
      meta.content = 'kept'
    })

    view.render(THEMES.DARK)

    assert.deepEqual(
      metas.map(({ content }) => content),
      ['kept', 'kept'],
    )
  })
})

describe('ThemeView.transitionTo', () => {
  it('switches at once without View Transitions', () => {
    view.transitionTo(THEMES.LIGHT)

    assert.equal(root.dataset.theme, THEMES.LIGHT)
  })

  it('switches at once when the user prefers reduced motion', () => {
    const transition = startViewTransition()

    reducedMotionQuery.matches = true
    view.transitionTo(THEMES.LIGHT)

    assert.equal(transition.mock.callCount(), 0)
    assert.equal(root.dataset.theme, THEMES.LIGHT)
  })

  it('reveals the new theme from the button in a View Transition', async () => {
    const transition = startViewTransition()

    mock.method(button, 'getBoundingClientRect', () => ({
      left: 10,
      top: 20,
      width: 40,
      height: 40,
    }))

    view.transitionTo(THEMES.LIGHT)
    await Promise.resolve()

    const x = 30
    const y = 40
    const radius = Math.hypot(
      Math.max(x, innerWidth - x),
      Math.max(y, innerHeight - y),
    )

    assert.equal(transition.mock.callCount(), 1)
    assert.equal(root.dataset.theme, THEMES.LIGHT)
    assert.equal(root.style.getPropertyValue('--theme-reveal-x'), '30px')
    assert.equal(root.style.getPropertyValue('--theme-reveal-y'), '40px')
    assert.equal(root.style.getPropertyValue('--theme-reveal-radius'), `${radius}px`)
  })
})

describe('ThemeView.onToggle', () => {
  it('reports a click on the button', () => {
    const handler = mock.fn()

    view.onToggle(handler)
    button.click()

    assert.equal(handler.mock.callCount(), 1)
  })
})
