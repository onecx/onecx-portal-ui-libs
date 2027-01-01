// Which files are mutated. The same lists are used by stryker.config.mjs and the tools.
const { matchesGlob } = require('node:path')

const SOURCE_DIRS = ['src', 'testing', 'mocks', 'guards', 'cdk', 'style', 'theme', 'scripts']
const EXTENSIONS = ['ts', 'tsx', 'js', 'jsx', 'cjs', 'mjs']
// relative to libs/<lib>/
const EXCLUDED = [
  '**/*.{spec,test}.{ts,tsx}',
  '**/*.{spec-setup,setup,assertions}.ts',
  '**/*.{spec-helpers,test-helpers}.ts',
  '**/filter-view-spec-support/**',
  '**/test-{setup,env-flags}.ts',
  '**/*.d.ts',
  '**/generated/**',
  '**/angular-locales.ts',
  '**/*.stories.{ts,tsx}',
  '**/storybook-*.ts',
  '**/*.harness.ts',
  'testing/**',
]

function isSource(file) {
  const [root, , ...rest] = file.split('/')
  const path = rest.join('/')
  if (root !== 'libs' || !SOURCE_DIRS.includes(rest[0]) || !EXTENSIONS.includes(path.split('.').at(-1))) return false
  return !EXCLUDED.some((pattern) => matchesGlob(path, pattern))
}

module.exports = { SOURCE_DIRS, EXTENSIONS, EXCLUDED, isSource }
