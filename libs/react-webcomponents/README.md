# @onecx/react-webcomponents

`@onecx/react-webcomponents` manages React webcomponents in OneCX applications, enabling component sharing.
More information about OneCX libraries can be found in the [OneCX documentation](https://onecx.github.io/docs/documentation/current/onecx-portal-ui-libs/index.html).

## Installation

```bash
npm install @onecx/react-webcomponents @r2wc/react-to-web-component
```

`@r2wc/react-to-web-component` is provided by the consuming application and is not bundled into `@onecx/react-webcomponents`.

## Synced routing

`SyncedRouterProvider` keeps the React Router location in step with the OneCX shell. `useSyncedLocation().url` is the router **pathname only**: query and hash are not included. Read the full URL from `useLocation()` when you need them.

**Publisher contract.** `CurrentLocationTopic` is only a trigger for the router. When an event arrives, the provider reads `window.location` and, if it differs from the location the router was last asked to show, follows it. Following updates the router's location without writing a history entry, so it is not published back and leaves the entry of whoever navigated (the shell or another app on the page) untouched. The URL carried in the payload is not read. Every publisher (the shell and any other remote) must therefore update `window.location` (through `history.pushState` or `history.replaceState`) before it publishes the event. An event published without moving the browser location is ignored. Locations outside the deployment path are ignored too and logged as a warning.

**Entrypoint.** `withApp` / `withRemote` (from `@onecx/react-utils`) pass `entrypoint="app"` or `entrypoint="remote"`:

- `app` (the Current App): the router renders only after the first `currentMfe` is known, so the app base is available from the first render (`useSyncedNavigation().appBasePath`, and `useAppHref()` when the configuration is loaded). It follows only URLs under its own base, including back/forward, and keeps its last page while the shell switches to another app. Build route paths from `appBasePath`.
- `remote` (Remote Components): follows every URL inside the deployment path.
- Without an `entrypoint` (for example `withSyncedRouter`) the router does not wait and follows every URL inside the deployment path.

**Publishing.** The shell's history patch announces every navigation the app writes to history, so the provider publishes only back/forward traversals to `CurrentLocationTopic`.

**`history.state` is not durable.** Routers that follow the shell with a history write (the shell itself, Angular apps) replace the entry's state. Navigation state passed with `navigate(url, { state })` is available while the page is shown, but not after back/forward or a reload: keep such data in the URL or in app state.

**Integrations.** `useSyncedNavigation()` exposes the router's navigation API (guards for own navigations, location change notifications, URL conversion). The guard hooks in `@onecx/react-utils` are built on it.

## Additional Commands

- `npx nx run react-webcomponents:build` - Builds the library and outputs the result to the `dist` folder.
- `npx nx run react-webcomponents:test` - Runs the unit tests for the library.
- `npx nx run react-webcomponents:lint` - Lints the library's codebase.
- `npx nx run react-webcomponents:release` - Releases a new version of the library to npm, following semantic versioning guidelines.
