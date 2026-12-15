import assert from 'node:assert/strict'
import { it, mock } from 'node:test'

it('applies a stored theme over the system one', async () => {
  localStorage.setItem('theme', 'light')
  mock.method(globalThis, 'matchMedia', () => ({ matches: false }))

  await import('../src/scripts/themeHead.js')

  assert.equal(document.documentElement.dataset.theme, 'light')
})
