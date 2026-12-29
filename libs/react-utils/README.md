# @onecx/react-utils

`@onecx/react-utils` includes utility services and helper functions for React applications in the OneCX ecosystem.
More information about OneCX libraries can be found in the [OneCX documentation](https://onecx.github.io/docs/documentation/current/onecx-portal-ui-libs/index.html).

## Installation

```bash
npm install @onecx/react-utils
```

## Navigation guards

Apps built with `withApp` / `withRemote` take part in the OneCX cross-app guard protocol through the `GuardsConnector` that `withBaseProviders` renders inside the synced router. Pass destination guards in the HOC options to register them before descendants render or run startup effects:

```tsx
import { withApp } from '@onecx/react-utils'
import { useCanActivate, useCanDeactivate, useCanDeactivateRoute } from '@onecx/react-utils/guards'
import { useSyncedNavigation } from '@onecx/react-webcomponents'
import { Outlet, Routes } from 'react-router'

const GuardedApp = withApp(AppRoutes, appGlobals, {
  canActivateGuards: [
    {
      path: (appBasePath) => `${appBasePath ?? '/app'}/admin/*`,
      guard: () => userIsAdmin(),
    },
  ],
})

function EditForm({ dirty }: { dirty: boolean }) {
  // Refuses leaving the page (own navigations and other apps' navigation requests) while there are unsaved changes.
  useCanDeactivate(() => !dirty || window.confirm('Discard changes?'))
  return <form>…</form>
}

function ProjectLayout({ dirty }: { dirty: boolean }) {
  // Protect leaving a project without blocking navigation between its child routes.
  useCanDeactivateRoute('/app/projects/:projectId', () => !dirty || window.confirm('Discard changes?'))
  return <Outlet />
}

function AppRoutes() {
  const { appBasePath } = useSyncedNavigation()
  // Runs while mounted for the app's own navigation and other apps' guard checks.
  useCanActivate(`${appBasePath}/admin/*`, () => userIsAdmin())
  return <Routes>…</Routes>
}
```

A guard returns (or resolves) `false` to refuse; a thrown or rejected guard and a failed cross-app gather also deny navigation and are logged. The registration `path` may be a function of `appBasePath`; for `withRemote`, that value can be undefined, so provide an absolute fallback or use a static absolute path. Invalid, empty, or relative results fail closed. Use HOC configuration when guards must survive suspended route trees or protect startup navigations. `CanActivateRegistration` and the path-based `useCanActivate(path, guard)` hook remain available for guards whose lifecycle intentionally follows a mounted component; Suspense removes these registrations while hiding their subtree. Own navigations wait for every app's verdict before they write history; guard checks of other apps are answered without navigating; when the shell has already moved the URL the guards run but cannot veto; a refused initial location makes the shell go back (`revertNavigation`). Same-document Back/Forward checks mounted React routers' local guards after the URL moves; a denial replaces the traversed entry with the last agreed URL and state. Shell and Angular routers act independently, and cross-document traversals cannot reliably be blocked. The older handle-based hooks (`useGuardCheck`, `useWrappedGuards`, `useGuardsGatherer`) need a data router; inside a `GuardsConnector`, `useGuardsGatherer` stays inactive.

Connector activation guards can return or resolve `{ redirectTo: '/app/my-app/login' }` for own, initial or Shell navigation;
deactivation redirects apply to own navigation. The absolute URL must stay within the known app base, or within the
deployment path for a Remote Component; invalid targets and redirect cycles fail closed.
Destinations are rechecked before rendering. Activation redirects override activation denials, including logged guard
throws or rejections, but deactivation denial or unresolved activation policy blocks redirects. Cross-app checks answer without navigating; Shell activation redirects run
a guarded replacement. A Back/Forward traversal to a redirecting destination is restored first, then the redirect is
applied as a guarded replacement; any denial, including deactivation, keeps the restored page. Standalone guards do not redirect.

For `withApp`, the initial route remains hidden until its static `canActivateGuards` allow it. A denial keeps it hidden while requesting the Shell to revert; a newer location supersedes the pending check. Mounted registrations cannot protect this route, and initial guards must not depend on gated children mounting. The initial gate does not apply to `withRemote`.

For inherited route policies, pass a complete React Router route definition tree:

```tsx
import type { RouteObject } from 'react-router'
import type { OnecxRouteHandle } from '@onecx/react-utils/guards'

const routes: RouteObject[] = [
  {
    path: 'teams/:team',
    handle: { onecx: { canActivateChild: ({ params }) => mayViewTeam(params.team) } } satisfies OnecxRouteHandle,
    children: [
      {
        path: 'orders/:id',
        handle: {
          onecx: { canActivate: ({ params, route }) => mayViewOrder(params.id, route?.match.route.handle) },
        } satisfies OnecxRouteHandle,
        element: <OrderPage />,
      },
    ],
  },
]

const GuardedApp = withApp(AppRoutes, appGlobals, {
  canActivateGuards: [{ routes, basename: (base) => base ?? '/app/sample-app' }],
})
```

`canActivateChild` applies to matched descendants, including nonempty splats; `canActivate` applies to the final match and to any parent owning the same destination pathname, such as a parent of an index or pathless route. Both policies can therefore run on the same route. `route.matches` is the matched branch and `route.match` is the policy-owning match, including its route metadata; `params` contains the target parameters. Route context is provided only for route policies. The basename defaults to `/`; remote apps must provide a fallback if deriving it from an unavailable base path. Route and path registrations can be combined.

The supplied tree must include every guarded descendant, including routes rendered by separate nested `<Routes>` or `useRoutes` calls. For example, if `teams/:team/*` renders another `<Routes>` with `orders/:id`, register `{ path: 'teams/:team/*', children: [{ path: 'orders/:id', handle: /* policy */ }] }`. The connector cannot discover unmounted nested routes from their components; keep the definitions in sync.

Matching resolves a matched lazy route's handle before deciding, without rendering, running loaders or navigating. Lazy module functions may run and have their normal side effects; declare `lazy: { handle: () => import('./route').then((module) => module.handle) }` to load only the handle. Resolved handles are cached for this connector, but policies run on every check. An eager handle takes precedence, as in React Router. Failed lazy resolution and invalid policies deny; a later check retries a failed load.

These registrations accept `RouteObject` definitions (including objects also used by a data router), but do **not** integrate a data router. `withApp` / `withRemote` provide `SyncedRouterProvider`, which already renders a `<Router>`; a `RouterProvider` cannot be nested there, and data-router hooks such as `useMatches` are unavailable. Existing handle-based data-router hooks remain separate; this connector's pre-entry and non-navigating cross-app guarantees do not apply to them.

## Additional Commands

- `npx nx run react-utils:build` - Builds the library and outputs the result to the `dist` folder.
- `npx nx run react-utils:test` - Runs the unit tests for the library.
- `npx nx run react-utils:lint` - Lints the library's codebase.
- `npx nx run react-utils:release` - Releases a new version of the library to npm, following semantic versioning guidelines.
