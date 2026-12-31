import { render, renderToCanvas, setProjectAnnotations } from '@analogjs/storybook-angular/testing'
import { afterEach, beforeAll, expect } from 'vitest'
// The annotations of the framework, the addons and preview.ts, as the built Storybook composes them.
// @ts-expect-error -- virtual module of @storybook/builder-vite, without typings
import { getProjectAnnotations } from 'virtual:/@storybook/builder-vite/project-annotations.js'
import { a11yGate, forgetOpenRequests } from './a11y-browser-gate'

// The Vitest addon leaves the annotations to a setup file that sets them itself. `render` and
// `renderToCanvas` come last so that Analog's variants, which give the canvas an id, win.
// The Vitest addon sets the global `a11y.manual` of every story to false, over the `initialGlobals` of
// preview.ts, so the addon-a11y scan is switched off again here. The addon panel does not load this file.
function switchOffAddonScan({ globals }: { globals: Record<string, unknown> }) {
  globals['a11y'] = { manual: true }
  forgetOpenRequests()
}

const project = setProjectAnnotations([
  getProjectAnnotations(),
  { render, renderToCanvas, beforeEach: switchOffAddonScan, afterEach: a11yGate },
])

beforeAll(project.beforeAll)

// The gate has to be the only scan. A report of the addon means that its scan ran too.
afterEach(({ task }) => {
  const { reports = [] } = task.meta as { reports?: { type: string }[] }
  expect(
    reports.filter((report) => report.type === 'a11y'),
    'reports of the addon-a11y scan'
  ).toEqual([])
})
