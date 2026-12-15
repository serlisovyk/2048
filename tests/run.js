import process from 'node:process'
import { run } from 'node:test'
import { spec } from 'node:test/reporters'

const files = process.argv.slice(2).filter((arg) => !arg.startsWith('--'))
const coverage = process.argv.includes('--coverage')
const threshold = coverage ? 100 : 0

run({
  globPatterns: files.length > 0 ? files : ['tests/**/*.test.js'],
  execArgv: ['--import', './tests/support/setup.js'],
  coverage,
  coverageIncludeGlobs: ['src/scripts/**'],
  lineCoverage: threshold,
  branchCoverage: threshold,
  functionCoverage: threshold,
})
  .on('test:fail', () => {
    process.exitCode = 1
  })
  .compose(spec)
  .pipe(process.stdout)
