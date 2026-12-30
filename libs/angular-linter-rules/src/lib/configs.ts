import type { TSESLint } from '@typescript-eslint/utils'
import { applicationRules, testingRules } from './rules'

const pluginName = '@onecx/angular-linter-rules'

function createConfig(rules: Record<string, unknown>, severity: 'warn' | 'error'): TSESLint.Linter.Config {
  return {
    plugins: [pluginName],
    rules: Object.fromEntries(Object.keys(rules).map((ruleName) => [`${pluginName}/${ruleName}`, severity])),
  }
}

export const configs: Record<string, TSESLint.Linter.Config> = {
  recommended: createConfig(applicationRules, 'warn'),
  testing: createConfig(testingRules, 'error'),
}
