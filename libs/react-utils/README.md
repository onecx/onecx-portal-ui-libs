# @onecx/react-utils

`@onecx/react-utils` includes utility services and helper functions for React applications in the OneCX ecosystem.
More information about OneCX libraries can be found in the [OneCX documentation](https://onecx.github.io/docs/documentation/current/onecx-portal-ui-libs/index.html).

## Installation

```bash
npm install @onecx/react-utils
```

## Navigation guards

Apps built with `withApp` / `withRemote` take part in the OneCX cross-app guard protocol through the `GuardsConnector` that `withBaseProviders` renders inside the synced router. Register guards with hooks:

```tsx
import { useCanActivate, useCanDeactivate } from '@onecx/react-utils/guards'
import { useSyncedNavigation } from '@onecx/react-webcomponents'

function EditForm({ dirty }: { dirty: boolean }) {
  // Refuses leaving the page (own navigations and other apps' navigation requests) while there are unsaved changes.
  useCanDeactivate(() => !dirty || window.confirm('Discard changes?'))
  return <form>…</form>
}

function AppRoutes() {
  const { appBasePath } = useSyncedNavigation()
  // Runs before the app's own navigation, for other apps' guard checks, and for the initial location.
  useCanActivate(`${appBasePath}/admin/*`, () => userIsAdmin())
  return <Routes>…</Routes>
}
```

A guard returns (or resolves) `false` to refuse. Own navigations wait for every app's verdict before they write history; guard checks of other apps are answered without navigating; when the shell has already moved the URL the guards run but cannot veto; a refused initial location makes the shell go back (`revertNavigation`). Back/forward is not guarded. The older handle-based hooks (`useGuardCheck`, `useWrappedGuards`, `useGuardsGatherer`) need a data router; inside a `GuardsConnector`, `useGuardsGatherer` stays inactive.

## Additional Commands

- `npx nx run react-utils:build` - Builds the library and outputs the result to the `dist` folder.
- `npx nx run react-utils:test` - Runs the unit tests for the library.
- `npx nx run react-utils:lint` - Lints the library's codebase.
- `npx nx run react-utils:release` - Releases a new version of the library to npm, following semantic versioning guidelines.
