import assert from 'node:assert/strict'
import { it, mock } from 'node:test'

it('follows the system theme when storage cannot be read', async () => {
  mock.method(localStorage, 'getItem', () => {
    throw new Error('blocked')
  })
  mock.method(globalThis, 'matchMedia', () => ({ matches: true }))

  await import('../src/scripts/themeHead.js')

  assert.equal(document.documentElement.dataset.theme, 'light')
})
