import type { Preview } from '@storybook/angular'
// The global styles of all stories, in cascade order. The files of ../assets are imported through a style
// sheet of this folder: staticDirs serves the URL /assets/..., so Vite cannot load them as modules there.
import '@openng/icons/openng-icons.css'
import './tailwind.css'
import './theme_defaults.scss'
import '../src/lib/directives/loading-indicator.directive.scss'
import '../src/lib/directives/content.directive.scss'
import './reduced-motion.scss'
import { patchOptimusAutoFocus } from '../src/lib/utils/optimus-autofocus-patch.utils'

// Stories import Optimus modules directly (e.g. `optimus/table`), that applies the Optimus  AutoFocus patch does not run in the Storybook bundle.
patchOptimusAutoFocus()

const preview: Preview = {
  // `manual` switches off the automatic per-story scan of @storybook/addon-a11y; the addon panel still
  // works. That scan runs during the story render, before translated labels have arrived. The gate of
  // a11y-browser-gate.ts is the only scan of an automated run; vitest.setup.ts sets this value again,
  // because the Vitest addon overrides it.
  initialGlobals: { a11y: { manual: true } },
  parameters: {
    // Gate every story by default. This has to be set here and not only defaulted in the gate:
    // @storybook/addon-a11y publishes its own global `parameters.a11y.test = 'todo'`, which a story
    // that sets nothing would inherit.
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
