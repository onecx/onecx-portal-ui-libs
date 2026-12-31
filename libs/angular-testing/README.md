# @onecx/angular-testing

`@onecx/angular-testing` contains testing utilities for OneCX applications.
More information about OneCX libraries can be found in the [OneCX documentation](https://onecx.github.io/docs/documentation/current/onecx-portal-ui-libs/index.html).

## Installation

```bash
npm install @onecx/angular-testing
```

## Accessibility testing

`expectNoAxeViolations` uses [axe-core](https://github.com/dequelabs/axe-core), which is an **optional** peer dependency. Install it if you use the helper: `npm install --save-dev axe-core`. With Vitest on `happy-dom`, add a setup file with the line `;(globalThis as Record<string, unknown>)['__Zone_disable_MutationObserver'] = true` to `test.setupFiles` of your Vitest config, before the setup file that loads zone.js. Without it axe-core fails on load with `observer.observe is not a function`.

## Additional Commands

- `npx nx run angular-testing:build` - Builds the library and outputs the result to the `dist` folder.
- `npx nx run angular-testing:test` - Runs the unit tests for the library.
- `npx nx run angular-testing:lint` - Lints the library's codebase.
- `npx nx run angular-testing:release` - Releases a new version of the library to npm, following semantic versioning guidelines.
