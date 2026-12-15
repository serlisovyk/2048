import assert from 'node:assert/strict'
import { beforeEach, describe, it, mock } from 'node:test'
import { DIRECTIONS, SWIPE_THRESHOLD_PX } from '../../src/scripts/constants.js'
import { SwipeInput } from '../../src/scripts/input/SwipeInput.js'
import { appendElement, dispatchPointer, swipe } from '../support/dom.js'

const FAR = SWIPE_THRESHOLD_PX + 10

let container
let surface
let onDirection

beforeEach(() => {
  document.body.replaceChildren()

  container = appendElement('div')
  surface = appendElement('div', container)
  onDirection = mock.fn()

  new SwipeInput({ target: container, onDirection }).bind()
})

describe('SwipeInput', () => {
  it('turns a swipe into a direction', () => {
    const cases = [
      [FAR, 5, DIRECTIONS.RIGHT],
      [-FAR, 5, DIRECTIONS.LEFT],
      [5, FAR, DIRECTIONS.DOWN],
      [5, -FAR, DIRECTIONS.UP],
    ]

    for (const [deltaX, deltaY, direction] of cases) {
      swipe(surface, deltaX, deltaY)

      assert.equal(onDirection.mock.calls.at(-1).arguments[0], direction)
    }
  })

  it('ignores a swipe shorter than the threshold', () => {
    swipe(surface, SWIPE_THRESHOLD_PX - 1, 0)

    assert.equal(onDirection.mock.callCount(), 0)
  })

  it('ignores a secondary pointer, another button or a press on a control', () => {
    const button = appendElement('button', container)

    swipe(surface, FAR, 0, { isPrimary: false })
    swipe(surface, FAR, 0, { button: 2 })
    swipe(button, FAR, 0)

    assert.equal(onDirection.mock.callCount(), 0)
  })

  it('ignores a swipe that starts or ends while a dialog is open', () => {
    const dialog = appendElement('dialog', container)
    dialog.showModal()
    swipe(surface, FAR, 0)

    dispatchPointer(surface, 'pointerdown', { clientX: 100, clientY: 100 })
    dialog.close()
    dialog.showModal()
    dispatchPointer(surface, 'pointerup', { clientX: 100 + FAR, clientY: 100 })

    dialog.close()
    dispatchPointer(surface, 'pointerdown', { clientX: 100, clientY: 100 })
    dialog.showModal()
    dispatchPointer(surface, 'pointerup', { clientX: 100 + FAR, clientY: 100 })

    assert.equal(onDirection.mock.callCount(), 0)
  })

  it('ignores the end of another pointer and a cancelled swipe', () => {
    dispatchPointer(surface, 'pointerdown', { clientX: 100, clientY: 100 })
    dispatchPointer(surface, 'pointerup', {
      clientX: 100 + FAR,
      clientY: 100,
      pointerId: 2,
    })
    dispatchPointer(surface, 'pointercancel', { pointerId: 2 })
    dispatchPointer(surface, 'pointercancel', { pointerId: 1 })
    dispatchPointer(surface, 'pointerup', { clientX: 100 + FAR, clientY: 100 })

    assert.equal(onDirection.mock.callCount(), 0)
  })
})
