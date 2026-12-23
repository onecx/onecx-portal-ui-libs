import type { Preview } from '@storybook/angular'
import { patchOptimusAutoFocus } from '../src/lib/utils/optimus-autofocus-patch.utils'

// Stories import Optimus modules directly (e.g. `optimus/table`), that applies the Optimus  AutoFocus patch does not run in the Storybook bundle.
patchOptimusAutoFocus()

const preview: Preview = {
  parameters: {
    // Gate every story by default. This has to be set here and not defaulted in the test-runner:
    // @storybook/addon-a11y publishes its own global `parameters.a11y.test = 'todo'`, which a story
    // that sets nothing would inherit, so the test-runner can never tell "not set" from "todo".
    // A story overrides this with `a11y: { test: 'off' | 'todo' | 'error' }` when it needs to.
    a11y: { test: 'error' },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/,
      },
    },
    options: {
      storySort: {
        method: 'alphabetical',
        order: ['Components', '*'],
      },
    },
  },
  tags: ['autodocs'],
}

export default preview
