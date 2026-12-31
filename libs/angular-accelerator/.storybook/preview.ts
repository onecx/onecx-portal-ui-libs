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
  // Keep the addon's in-browser scan out of the automated gate. The addon scans `document.body` inside
  // its `afterEach`, which Storybook fires *during* story render, and `test-storybook` turns that report
  // into a rejection in the `TEST_RUNNER_RENDERED_EVENT` listener — so it runs before any hook can wait
  // for the story to settle, and a story whose labels arrive asynchronously is scanned while the canvas
  // is still unlabelled. `postVisit` in test-runner.ts is then the only scan, and it runs after
  // `waitForSettledCanvas`.
  //
  // The scopes differ on purpose: the addon covers `document.body` with axe's default rule set, while
  // `postVisit` covers `#storybook-root` with the WCAG rules plus the best-practice rules that carry no WCAG
  // tag (see a11y-rule-scope.ts). Page-level best-practice rules are out of scope for a single story, which
  // renders one component and not a page.
  // The addon panel keeps working: `manual` only suppresses the automatic per-story run.
  // The Vitest addon overrides this value; vitest.setup.ts sets it again for that run.
  initialGlobals: { a11y: { manual: true } },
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
