import assert from 'node:assert/strict'
import { beforeEach, describe, it, mock } from 'node:test'
import { SettingsView } from '../../src/scripts/ui/SettingsView.js'
import { appendElement } from '../support/dom.js'

let elements
let view

const radioGroup = (name, values) => {
  return values
    .map(
      (value) =>
        `<label><input type="radio" name="${name}" value="${value}" /><span>${value}</span></label>`,
    )
    .join('')
}

const inputsOf = (name) => [
  ...elements.dialog.querySelectorAll(`input[name="${name}"]`),
]

const change = (target) => {
  target.dispatchEvent(new Event('change', { bubbles: true }))
}

beforeEach(() => {
  document.body.replaceChildren()

  const dialog = appendElement('dialog')

  dialog.innerHTML = `
    ${radioGroup('boardSize', [3, 4, 5])}
    ${radioGroup('winTile', ['', '', ''])}
    <dd data-statistic="played"></dd>
    <dd data-statistic="wins"></dd>
    <select></select>
  `

  elements = {
    dialog,
    openButton: appendElement('button'),
    closeButton: appendElement('button', dialog),
    resetStatisticsButton: appendElement('button', dialog),
  }

  view = new SettingsView(elements)
})

describe('SettingsView render', () => {
  it('fills in the choices and checks the current values', () => {
    view.render({ boardSize: 5, winTile: 4096 }, { winTile: [2048, 4096, 8192] })

    assert.deepEqual(
      inputsOf('winTile').map(({ value }) => value),
      ['2048', '4096', '8192'],
    )
    assert.deepEqual(
      inputsOf('winTile').map((input) => input.nextElementSibling.textContent),
      ['2048', '4096', '8192'],
    )
    assert.deepEqual(
      [...elements.dialog.querySelectorAll('input:checked')].map(
        ({ value }) => value,
      ),
      ['5', '4096'],
    )
  })

  it('renders the statistics and hides their reset button when all are 0', () => {
    view.renderStatistics({ played: 3, wins: 1 })

    assert.deepEqual(
      [...elements.dialog.querySelectorAll('[data-statistic]')].map(
        ({ textContent }) => textContent,
      ),
      ['3', '1'],
    )
    assert.equal(elements.resetStatisticsButton.hidden, false)

    view.renderStatistics({ played: 0, wins: 0 })

    assert.equal(elements.resetStatisticsButton.hidden, true)
  })
})

describe('SettingsView dialog', () => {
  it('opens on the checked option, scrolled to the top', () => {
    view.render({ boardSize: 4, winTile: 0 }, {})
    elements.dialog.scrollTop = 40

    view.open()

    assert.equal(elements.dialog.open, true)
    assert.equal(elements.dialog.scrollTop, 0)
    assert.equal(document.activeElement, inputsOf('boardSize')[1])
  })

  it('opens without moving focus when nothing is checked', () => {
    view.open()

    assert.equal(elements.dialog.open, true)
    assert.equal(document.activeElement, document.body)
  })

  it('focuses a setting or the statistics reset button', () => {
    view.render({ boardSize: 3, winTile: 0 }, {})
    view.open()

    view.focusSetting('boardSize')
    assert.equal(document.activeElement, inputsOf('boardSize')[0])

    view.focusResetStatistics()
    assert.equal(document.activeElement, elements.resetStatisticsButton)
  })

  it('closes on the close button and on Escape, returning focus to the open button', () => {
    view.open()
    elements.closeButton.click()

    assert.equal(elements.dialog.open, false)
    assert.equal(document.activeElement, elements.openButton)

    view.open()
    const event = new Event('cancel', { cancelable: true })

    elements.dialog.dispatchEvent(event)

    assert.equal(event.defaultPrevented, true)
    assert.equal(elements.dialog.open, false)

    view.open()
    view.close()

    assert.equal(elements.dialog.open, false)
  })
})

describe('SettingsView actions', () => {
  it('reports open, statistics reset and a changed named control', () => {
    const onOpen = mock.fn()
    const onReset = mock.fn()
    const onChange = mock.fn()

    view.onOpen(onOpen)
    view.onResetStatistics(onReset)
    view.onChange(onChange)

    elements.openButton.click()
    elements.resetStatisticsButton.click()
    change(inputsOf('boardSize')[2])
    change(elements.dialog.querySelector('select'))

    assert.equal(onOpen.mock.callCount(), 1)
    assert.equal(onReset.mock.callCount(), 1)
    assert.deepEqual(
      onChange.mock.calls.map(({ arguments: args }) => args),
      [['boardSize', '5']],
    )
  })
})
