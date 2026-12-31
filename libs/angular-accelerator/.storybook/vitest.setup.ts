import { render, renderToCanvas, setProjectAnnotations } from '@analogjs/storybook-angular/testing'
import { beforeAll } from 'vitest'
// The annotations of the framework, the addons and preview.ts, as the built Storybook composes them.
// @ts-expect-error -- virtual module of @storybook/builder-vite, without typings
import { getProjectAnnotations } from 'virtual:/@storybook/builder-vite/project-annotations.js'
import { a11yGate } from './a11y-browser-gate'

// The Vitest addon leaves the annotations to a setup file that sets them itself. `render` and
// `renderToCanvas` come last so that Analog's variants, which give the canvas an id, win.
const project = setProjectAnnotations([getProjectAnnotations(), { render, renderToCanvas, afterEach: a11yGate }])

beforeAll(project.beforeAll)
