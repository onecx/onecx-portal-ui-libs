import { configs } from './configs'

describe('configs', () => {
  it('given the recommended config, when its rules are read, then they are the application rules as warnings', () => {
    expect(configs['recommended'].rules).toEqual({
      '@onecx/angular-linter-rules/no-subscribe-assignment': 'warn',
      '@onecx/angular-linter-rules/no-translate-instant': 'warn',
      '@onecx/angular-linter-rules/prefer-translate-params': 'warn',
    })
  })

  it('given the testing config, when its rules are read, then they are the test rules as errors', () => {
    expect(configs['testing'].rules).toEqual({
      '@onecx/angular-linter-rules/no-focused-or-skipped-tests': 'error',
      '@onecx/angular-linter-rules/no-logic-in-tests': 'error',
      '@onecx/angular-linter-rules/no-non-public-access-in-tests': 'error',
    })
  })
})
