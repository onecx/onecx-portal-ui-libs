# @onecx/angular-testing

`@onecx/angular-testing` contains testing utilities for OneCX applications.
More information about OneCX libraries can be found in the [OneCX documentation](https://onecx.github.io/docs/documentation/current/onecx-portal-ui-libs/index.html).

## Installation

```bash
npm install @onecx/angular-testing
```

## Accessibility testing

`expectNoAxeViolations` uses [axe-core](https://github.com/dequelabs/axe-core), which is an **optional** peer dependency. Install it if you use the helper: `npm install --save-dev axe-core`. On the `@happy-dom/jest-environment` the jest `setupFiles` must also set `__Zone_disable_MutationObserver` before zone.js is loaded (see `libs/angular-accelerator/src/test-env-flags.ts`).

## Additional Commands

- `npx nx run angular-testing:build` - Builds the library and outputs the result to the `dist` folder.
- `npx nx run angular-testing:test` - Runs the unit tests for the library.
- `npx nx run angular-testing:lint` - Lints the library's codebase.
- `npx nx run angular-testing:release` - Releases a new version of the library to npm, following semantic versioning guidelines.
