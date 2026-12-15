import { readFileSync } from 'node:fs'

const html = readFileSync(new URL('../../src/index.html', import.meta.url), 'utf8')

export const loadGamePage = () => {
  const start = html.indexOf('>', html.indexOf('<html')) + 1

  document.documentElement.innerHTML = html.slice(start, html.lastIndexOf('</html>'))
}
