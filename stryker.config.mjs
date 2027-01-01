import sources from './tools/mutation-sources.js'

const { SOURCE_DIRS, EXTENSIONS, EXCLUDED } = sources
const lib = process.env.MUTATION_LIB
if (!lib) throw new Error('Set MUTATION_LIB to the name of a directory in libs/')

export default {
  testRunner: 'vitest',
  plugins: ['@stryker-mutator/vitest-runner'],
  ignorers: ['angular'],
  // `related` runs only the specs that import the mutated files. tools/mutation-check-files.js turns it off if none does.
  vitest: { configFile: `libs/${lib}/vitest.config.mts`, related: !process.env.MUTATION_ALL_TESTS },
  mutate: [
    `libs/${lib}/{${SOURCE_DIRS.join(',')}}/**/*.{${EXTENSIONS.join(',')}}`,
    ...EXCLUDED.map((pattern) => `!libs/${lib}/${pattern}`),
  ],
  ignorePatterns: ['.angular', '.claude', '.nx', 'dist', 'reports', 'coverage'],
  reporters: ['clear-text', 'progress', 'html', 'json'],
  htmlReporter: { fileName: `reports/mutation/${lib}/mutation.html` },
  jsonReporter: { fileName: `reports/mutation/${lib}/mutation.json` },
}
