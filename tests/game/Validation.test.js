import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { Validation } from '../../src/scripts/game/Validation.js'

describe('Validation.isCount', () => {
  it('accepts zero and positive whole numbers', () => {
    assert.equal(Validation.isCount(0), true)
    assert.equal(Validation.isCount(42), true)
  })

  it('rejects negatives, fractions, unsafe numbers and other types', () => {
    assert.equal(Validation.isCount(-1), false)
    assert.equal(Validation.isCount(1.5), false)
    assert.equal(Validation.isCount(Number.MAX_SAFE_INTEGER + 1), false)
    assert.equal(Validation.isCount('3'), false)
    assert.equal(Validation.isCount(null), false)
  })
})

describe('Validation.isTile', () => {
  it('accepts an empty cell and powers of two from 2', () => {
    for (const value of [0, 2, 4, 8, 2048, 65536]) {
      assert.equal(Validation.isTile(value), true, `${value}`)
    }
  })

  it('rejects 1, odd numbers, other even numbers and non-counts', () => {
    for (const value of [1, 3, 6, 12, -2, 2.5, '2', undefined]) {
      assert.equal(Validation.isTile(value), false, `${value}`)
    }
  })
})
