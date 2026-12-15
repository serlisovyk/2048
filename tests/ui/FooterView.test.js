import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { FooterView } from '../../src/scripts/ui/FooterView.js'

describe('FooterView', () => {
  it('writes the year after a separator', () => {
    const yearElement = document.createElement('span')

    new FooterView({ yearElement }).renderYear(2026)

    assert.equal(yearElement.textContent, ' · 2026')
  })
})
