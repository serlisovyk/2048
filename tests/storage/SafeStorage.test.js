import assert from 'node:assert/strict'
import { afterEach, beforeEach, describe, it, mock } from 'node:test'
import { SafeStorage } from '../../src/scripts/storage/SafeStorage.js'

const failing = () => {
  throw new Error('blocked')
}

beforeEach(() => localStorage.clear())

afterEach(() => mock.restoreAll())

describe('SafeStorage with working localStorage', () => {
  it('writes and reads strings, numbers and JSON', () => {
    const storage = new SafeStorage()

    storage.setValue('name', 'value')
    storage.setValue('count', 12)
    storage.setJson('object', { a: 1 })

    assert.equal(storage.getString('name'), 'value')
    assert.equal(storage.getNumber('count'), 12)
    assert.deepEqual(storage.getJson('object'), { a: 1 })
  })

  it('answers null or 0 for a missing key', () => {
    const storage = new SafeStorage()

    assert.equal(storage.getString('missing'), null)
    assert.equal(storage.getJson('missing'), null)
    assert.equal(storage.getNumber('missing'), 0)
  })

  it('answers 0 for a value that is not a number and null for broken JSON', () => {
    const storage = new SafeStorage()

    localStorage.setItem('count', 'many')
    localStorage.setItem('object', '{broken')

    assert.equal(storage.getNumber('count'), 0)
    assert.equal(storage.getJson('object'), null)
  })

  it('removes a key', () => {
    const storage = new SafeStorage()

    storage.setValue('name', 'value')
    storage.remove('name')

    assert.equal(localStorage.getItem('name'), null)
  })

  it('swallows a failing write, read or remove', () => {
    const storage = new SafeStorage()

    mock.method(localStorage, 'setItem', failing)
    mock.method(localStorage, 'getItem', failing)
    mock.method(localStorage, 'removeItem', failing)

    assert.doesNotThrow(() => storage.setValue('name', 'value'))
    assert.doesNotThrow(() => storage.remove('name'))
    assert.equal(storage.getString('name'), null)
  })
})

describe('SafeStorage without localStorage', () => {
  it('does nothing and answers empty values when localStorage throws on access', () => {
    const descriptor = Object.getOwnPropertyDescriptor(window, 'localStorage')

    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get: failing,
    })

    try {
      const storage = new SafeStorage()

      storage.setValue('name', 'value')
      storage.setJson('object', { a: 1 })
      storage.remove('name')

      assert.equal(storage.getString('name'), null)
      assert.equal(storage.getJson('object'), null)
      assert.equal(storage.getNumber('count'), 0)
    } finally {
      if (descriptor) Object.defineProperty(window, 'localStorage', descriptor)
      else delete window.localStorage
    }
  })
})
