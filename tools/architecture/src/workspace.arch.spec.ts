import { isTestCode } from './workspace'

describe('Workspace', () => {
  // Only the dedicated `.storybook` folder is Storybook test code, files whose name merely starts with `storybook-`
  // (storybook-translate.module.ts, storybook-theme.module.ts, storybook-config.ts, ...) belong to the published code.
  it.each([
    ['libs/angular-accelerator/.storybook/main.ts', true],
    ['libs/angular-accelerator/.storybook/preview.ts', true],
    ['libs/angular-accelerator/src/lib/a.stories.ts', true],
    ['libs/angular-accelerator/src/lib/storybook-translate.module.ts', false],
    ['libs/angular-accelerator/src/lib/storybook-theme.module.ts', false],
    ['libs/angular-accelerator/src/lib/storybook-breadcrumb.module.ts', false],
    ['libs/angular-accelerator/src/lib/components/interactive-data-view/storybook-config.ts', false],
  ])('should classify %s as test code: %s', (file, expected) => {
    expect(isTestCode(file)).toBe(expected)
  })
})
