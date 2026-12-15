import assert from 'node:assert/strict'
import { beforeEach, describe, it, mock } from 'node:test'
import { DIRECTIONS } from '../../src/scripts/constants.js'
import { KeyboardInput } from '../../src/scripts/input/KeyboardInput.js'
import { appendElement, pressKey } from '../support/dom.js'

let container
let onDirection

beforeEach(() => {
  document.body.replaceChildren()

  container = appendElement('div')
  onDirection = mock.fn()

  new KeyboardInput({ target: container, onDirection }).bind()
})

describe('KeyboardInput', () => {
  it('turns arrows and WASD into directions and prevents the default', () => {
    const cases = [
      ['ArrowUp', DIRECTIONS.UP],
      ['KeyS', DIRECTIONS.DOWN],
      ['KeyA', DIRECTIONS.LEFT],
      ['ArrowRight', DIRECTIONS.RIGHT],
    ]

    for (const [code, direction] of cases) {
      const event = pressKey(container, { code })

      assert.equal(event.defaultPrevented, true)
      assert.equal(onDirection.mock.calls.at(-1).arguments[0], direction)
    }
  })

  it('ignores other keys', () => {
    const event = pressKey(container, { code: 'Enter' })

    assert.equal(event.defaultPrevented, false)
    assert.equal(onDirection.mock.callCount(), 0)
  })

  it('ignores a key pressed with Ctrl, Meta or Alt', () => {
    for (const modifier of ['ctrlKey', 'metaKey', 'altKey']) {
      pressKey(container, { code: 'ArrowUp', [modifier]: true })
    }

    assert.equal(onDirection.mock.callCount(), 0)
  })

  it('ignores a key in an input, an editable element or an open dialog', () => {
    const input = appendElement('input', container)
    const editable = appendElement('div', container)
    const dialog = appendElement('dialog', container)
    const button = appendElement('button', dialog)

    editable.contentEditable = 'true'
    dialog.showModal()

    pressKey(input, { code: 'ArrowUp' })
    pressKey(editable, { code: 'ArrowUp' })
    pressKey(button, { code: 'ArrowUp' })

    assert.equal(onDirection.mock.callCount(), 0)
  })

  it('handles a key whose target is not an element', () => {
    const onDocumentDirection = mock.fn()

    new KeyboardInput({ target: document, onDirection: onDocumentDirection }).bind()
    pressKey(document, { code: 'ArrowDown' })

    assert.deepEqual(onDocumentDirection.mock.calls[0].arguments, [DIRECTIONS.DOWN])
  })
})
